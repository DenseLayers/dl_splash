import { hashToken } from './verification.mjs';

export const MAX_BODY_BYTES = 32 * 1024;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const METHODS = new Set(['human', 'ai_agent', 'both']);

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function invalid() {
  throw new RequestError(400, 'Check the submitted information.');
}

function validate(payload, taxonomy) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) invalid();
  if (payload.operation === 'verify') {
    if (typeof payload.signup_id !== 'string' || !UUID.test(payload.signup_id) ||
      typeof payload.verification_token !== 'string' || !UUID.test(payload.verification_token)) invalid();
    return { operation: 'verify', signup_id: payload.signup_id.toLowerCase(), verification_token: payload.verification_token.toLowerCase() };
  }
  if (typeof payload.signup_id !== 'string' || typeof payload.update_token !== 'string' || !UUID.test(payload.signup_id) || !UUID.test(payload.update_token)) invalid();
  const common = {
    signup_id: payload.signup_id.toLowerCase(),
    update_token: payload.update_token.toLowerCase(),
  };
  if (payload.operation === 'resend') return { ...common, operation: 'resend' };
  if (payload.operation === 'create') {
    if (typeof payload.name !== 'string' || !payload.name.trim() || payload.name.length > 120 || /[\u0000-\u001f\u007f]/.test(payload.name)) invalid();
    if (typeof payload.email !== 'string' || payload.email.length > 254 || /[\u0000-\u001f\u007f]/.test(payload.email) || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(payload.email.trim())) invalid();
    if (!METHODS.has(payload.review_method) || payload.website !== '') invalid();
    return { ...common, operation: 'create', name: payload.name.trim(), email: payload.email.trim().toLowerCase(), review_method: payload.review_method };
  }
  if (payload.operation !== 'save' || !Number.isSafeInteger(payload.revision) || payload.revision < 1) invalid();
  const categories = new Set(taxonomy.map(group => group.id));
  const fields = new Set(taxonomy.flatMap(group => group.fields.map(field => field[0])));
  for (const [values, allowed] of [[payload.category_ids, categories], [payload.field_ids, fields]]) {
    if (!Array.isArray(values) || values.length > allowed.size || new Set(values).size !== values.length || !values.every(value => typeof value === 'string' && allowed.has(value))) invalid();
  }
  if (typeof payload.other_interests !== 'string' || payload.other_interests.length > 4000 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(payload.other_interests)) invalid();
  return { ...common, operation: 'save', revision: payload.revision, category_ids: payload.category_ids, field_ids: payload.field_ids, other_interests: payload.other_interests.trim() };
}

async function readJSON(request, timeoutMs) {
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw new RequestError(415, 'Send JSON information.');
  }
  const length = request.headers.get('content-length');
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > MAX_BODY_BYTES)) {
    throw new RequestError(413, 'The submitted information is too large.');
  }
  const reader = request.body?.getReader();
  if (!reader) invalid();
  let timer;
  const expired = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new RequestError(408, 'The request took too long. Try again.')), timeoutMs);
  });
  try {
    const chunks = [];
    let size = 0;
    while (true) {
      const { value, done } = await Promise.race([reader.read(), expired]);
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) throw new RequestError(413, 'The submitted information is too large.');
      chunks.push(value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    try {
      return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    } catch {
      invalid();
    }
  } finally {
    clearTimeout(timer);
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

function isLocalOrigin(origin) {
  try {
    const url = new URL(origin);
    return url.origin === origin && ['http:', 'https:'].includes(url.protocol) && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  } catch {
    return false;
  }
}

export function createHandler({ taxonomy, repository, verification, allowedOrigins = /** @type {string[]} */ ([]), allowLocalhost = false, bodyTimeoutMs = 5000 }) {
  return async request => {
    const origin = request.headers.get('origin');
    const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', Vary: 'Origin' };
    const respond = (status, body) => new Response(body === null ? null : JSON.stringify(body), { status, headers });
    if (origin && !allowedOrigins.includes(origin) && !(allowLocalhost && isLocalOrigin(origin))) {
      return respond(403, { ok: false, error: 'This request is not allowed.' });
    }
    if (origin) headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'content-type';
    if (request.method === 'OPTIONS') return respond(204, null);
    if (request.method !== 'POST') {
      headers.Allow = 'POST, OPTIONS';
      return respond(405, { ok: false, error: 'Use POST to submit information.' });
    }
    if (!repository) return respond(503, { ok: false, error: 'Signup is unavailable. Try again later.' });
    try {
      const payload = validate(await readJSON(request, bodyTimeoutMs), taxonomy);
      if (payload.operation === 'verify') {
        const verification_token_hash = await hashToken(payload.verification_token);
        if (!await repository.verifyEmail({ signup_id: payload.signup_id, verification_token_hash })) return respond(400, { ok: false, error: 'This verification link is invalid, expired, or already used.' });
        return respond(200, { ok: true });
      }
      const { update_token, operation, ...data } = payload;
      data.token_hash = await hashToken(update_token);
      if (operation === 'create') {
        await repository.create(data);
        let verification_sent = false;
        if (verification) {
          try {
            await verification.send(data);
            verification_sent = true;
          } catch (error) {
            // A mail outage must not turn an already saved signup into a failure.
            console.error('Waitlist verification email unavailable', { signupId: data.signup_id, status: error.status || 503 });
          }
        }
        return respond(200, { ok: true, verification_sent });
      }
      if (operation === 'resend') {
        if (!verification) return respond(503, { ok: false, error: 'Email verification is unavailable.' });
        await verification.send(data, { resend: true });
        return respond(200, { ok: true });
      }
      const revision = await repository.save(data);
      return respond(200, { ok: true, revision });
    } catch (error) {
      if (error.status === 429 && Number.isSafeInteger(error.retryAfter)) {
        headers['Retry-After'] = String(error.retryAfter);
        return respond(429, { ok: false, error: 'Wait before requesting another verification email.' });
      }
      if (error instanceof RequestError) return respond(error.status, { ok: false, error: error.message });
      return respond(503, { ok: false, error: 'Could not save your information. Try again.' });
    }
  };
}

export function createPostgrestRepository({ url, serviceRoleKey, fetchImpl = fetch, timeoutMs = 8000 }) {
  if (!url || !serviceRoleKey) throw new Error('Missing private database configuration.');
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:' && !isLocalOrigin(parsed.origin)) throw new Error('Invalid database URL.');
  async function rpc(name, data) {
    const response = await fetchImpl(new URL(`/rest/v1/rpc/${name}`, parsed), {
      method: 'POST',
      headers: { apikey: serviceRoleKey, Authorization: `Bearer ${serviceRoleKey}`, 'Content-Type': 'application/json', 'Content-Profile': 'waitlist_api' },
      body: JSON.stringify(Object.fromEntries(Object.entries(data).map(([key, value]) => [`p_${key}`, value]))),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (response.status === 403) {
      throw new RequestError(403, 'This signup could not be updated.');
    }
    if (!response.ok) throw new Error('Database request failed.');
    return response.json();
  }
  return {
    async create(data) {
      if (await rpc('create_reviewer_waitlist_signup', data) !== true) throw new Error('Unexpected database response.');
    },
    async prepareVerification(data) { return rpc('prepare_waitlist_verification', data); },
    async markVerificationSent(data) { return rpc('mark_waitlist_verification_sent', data); },
    async verifyEmail(data) { return rpc('verify_waitlist_email', data); },
    async save(data) {
      const revision = await rpc('save_reviewer_waitlist_interests', data);
      if (!Number.isSafeInteger(revision) || revision < 1) throw new Error('Unexpected database response.');
      return revision;
    },
  };
}
