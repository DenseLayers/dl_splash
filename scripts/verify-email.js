const params = new URLSearchParams(location.hash.slice(1));
// Retain credentials only in memory after loading the email link.
history.replaceState(null, '', location.pathname + location.search);
const status = document.getElementById('status');
const button = document.getElementById('confirm');
const signupId = params.get('signup_id');
const token = params.get('token');
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
let endpoint;
try {
  endpoint = new URL(params.get('endpoint'));
  const hosted =
    endpoint.protocol === 'https:' &&
    endpoint.hostname.endsWith('.supabase.co') &&
    endpoint.pathname === '/functions/v1/reviewer-waitlist';
  const local =
    endpoint.protocol === 'http:' &&
    ['localhost', '127.0.0.1'].includes(endpoint.hostname) &&
    ['localhost', '127.0.0.1'].includes(location.hostname) &&
    endpoint.pathname === '/api';
  if (
    (!hosted && !local) ||
    endpoint.username ||
    endpoint.password ||
    endpoint.search ||
    endpoint.hash ||
    !uuid.test(signupId) ||
    !uuid.test(token)
  )
    throw new Error('Invalid verification link.');
  button.disabled = false;
} catch {
  status.textContent =
    'This link is incomplete or invalid. Open the full link from your confirmation email.';
  button.hidden = true;
}

// Opening the link alone must not verify an address; mail scanners follow links.
button.addEventListener('click', async () => {
  button.disabled = true;
  status.textContent = 'Confirming your email…';
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ operation: 'verify', signup_id: signupId, verification_token: token }),
      redirect: 'error',
      credentials: 'omit',
      signal: AbortSignal.timeout(15000),
    });
    const result = await response.json();
    if (!response.ok || result.ok !== true) {
      if (response.status === 400) {
        status.textContent =
          'This link has expired or was already used. Request a new email from your signup, or sign up again.';
        button.hidden = true;
        return;
      }
      throw new Error('Verification unavailable.');
    }
    document.querySelector('h1').textContent = 'Email confirmed!';
    status.textContent = "All done! We'll email you when we launch.";
    button.hidden = true;
  } catch {
    status.textContent = 'Couldn’t confirm your email. Please try again.';
    button.disabled = false;
  } finally {
    status.focus();
  }
});

// A second email link can target this same open tab.
window.addEventListener('hashchange', () => {
  if (location.hash) location.reload();
});
