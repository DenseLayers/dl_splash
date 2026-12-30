export function createEmailVerification({ repository, mailer, pageUrl, endpoint }) {
  const page = new URL(pageUrl);
  const api = new URL(endpoint);
  for (const url of [page, api]) {
    const local =
      url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if (
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      (url.protocol !== 'https:' && !local)
    ) {
      throw new Error('Verification URLs must use HTTPS (or localhost for development).');
    }
  }
  if (!repository || !mailer) throw new Error('Missing email verification configuration.');
  return {
    async send({ signup_id, token_hash }, { resend = false } = {}) {
      const token = crypto.randomUUID();
      const verification_token_hash = await hashToken(token);
      const data = { signup_id, token_hash, verification_token_hash, resend };
      const reservation = await repository.prepareVerification(data);
      if (reservation.status === 'verified') return;
      if (reservation.status === 'sent' && !resend) return;
      if (reservation.status === 'throttled' || reservation.status === 'sent') {
        const error = new Error('Wait before requesting another verification email.');
        error.status = 429;
        error.retryAfter = reservation.retry_after || 60;
        throw error;
      }
      if (reservation.status !== 'ready' || typeof reservation.email !== 'string') {
        throw new Error('Email verification was not reserved.');
      }
      const link = new URL(page);
      // Fragments stay out of HTTP access logs and referrer headers.
      link.hash = new URLSearchParams({ endpoint: api.href, signup_id, token }).toString();
      await mailer.send({ email: reservation.email, link: link.href });
      if (
        (await repository.markVerificationSent({ signup_id, verification_token_hash })) !== true
      ) {
        throw new Error('Email delivery acknowledgement could not be stored.');
      }
    },
    async confirm({ signup_id, verification_token }) {
      const verification_token_hash = await hashToken(verification_token);
      return repository.verifyEmail({ signup_id, verification_token_hash });
    },
  };
}

export async function hashToken(token) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return Array.from(new Uint8Array(bytes), (value) => value.toString(16).padStart(2, '0')).join('');
}
