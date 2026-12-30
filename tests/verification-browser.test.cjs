const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
let browser;
before(async () => {
  browser = await chromium.launch({
    headless: true,
    ...(process.env.WAITLIST_BROWSER_CHANNEL
      ? { channel: process.env.WAITLIST_BROWSER_CHANNEL }
      : {}),
  });
});
after(async () => {
  await browser?.close();
});
async function setup(t) {
  const { startVerificationServer } = await import('./verification-server.mjs');
  const server = await startVerificationServer();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(server.origin);
  t.after(async () => {
    await page.close();
    await server.close();
    assert.deepEqual(errors, []);
  });
  const first = page.locator('#first');
  await first.locator('#name').fill('Ada Lovelace');
  await first.locator('#email').fill('ada@example.org');
  await first.getByLabel('Both', { exact: true }).check();
  return { server, page, first };
}

test('connected widget persists signup and interests; email link verifies only after explicit confirmation', async (t) => {
  const { server, page, first } = await setup(t);
  await first.locator('[data-submit]').click();
  await first.locator('.optional').waitFor({ state: 'visible' });
  assert.equal(server.emails.length, 1);
  let row = (await server.db.query('select * from public.reviewer_waitlist')).rows[0];
  assert.equal(row.email_verified_at, null);
  await first.locator('[data-category="climate-science"]').check();
  await first.locator('[data-expand="medicine-clinical"]').click();
  await first.locator('[data-field="oncology"]').check();
  await first.locator('#other').fill('Message for founders');
  await first.getByRole('button', { name: 'Save', exact: true }).click();
  await first
    .getByRole('heading', {
      name: 'Your interests are saved. Check your inbox to confirm your email.',
    })
    .waitFor();
  row = (await server.db.query('select * from public.reviewer_waitlist')).rows[0];
  assert.deepEqual(row.category_ids, ['climate-science']);
  assert.deepEqual(row.field_ids, ['oncology']);
  assert.equal(row.other_interests, 'Message for founders');
  assert.equal(row.email_verified_at, null);
  await first.getByRole('button', { name: 'Resend confirmation email' }).click();
  await first.getByText(/Please wait before requesting another email/).waitFor();
  assert.equal(server.emails.length, 1);
  const link = server.emails[0].link;
  await page.goto(link);
  await page.getByRole('button', { name: 'Confirm my email' }).waitFor();
  assert.equal(new URL(page.url()).hash, '', 'token removed from address bar');
  row = (await server.db.query('select * from public.reviewer_waitlist')).rows[0];
  assert.equal(row.email_verified_at, null, 'opening the page does not consume the link');
  await page.getByRole('button', { name: 'Confirm my email' }).click();
  await page.getByRole('heading', { name: 'Email confirmed!' }).waitFor();
  assert.ok(
    (await server.db.query('select email_verified_at from public.reviewer_waitlist')).rows[0]
      .email_verified_at,
  );
  await page.goto(link);
  await page.getByRole('button', { name: 'Confirm my email' }).click();
  await page.getByText(/This link has expired or was already used/).waitFor();
});

test('SES failure still completes signup and interest saving without claiming email was sent', async (t) => {
  const { server, first } = await setup(t);
  server.controls.failSend = true;
  await first.locator('[data-submit]').click();
  await first.locator('.optional').waitFor({ state: 'visible' });
  assert.equal(
    (await server.db.query('select count(*) from public.reviewer_waitlist')).rows[0].count,
    1,
  );
  assert.equal(server.emails.length, 0);
  await first.locator('[data-category="climate-science"]').check();
  await first.getByRole('button', { name: 'Save', exact: true }).click();
  await first
    .getByRole('heading', { name: "All done! We'll email you when we launch.", exact: true })
    .waitFor();
  const row = (await server.db.query('select * from public.reviewer_waitlist')).rows[0];
  assert.deepEqual(row.category_ids, ['climate-science']);
  assert.equal(row.email_verified_at, null);
  assert.equal(
    await first.getByRole('button', { name: 'Resend confirmation email' }).isVisible(),
    false,
  );
});

test('verification page rejects incomplete and external links without making API requests', async (t) => {
  const { server, page } = await setup(t);
  const calls = [];
  page.on('request', (request) => {
    if (request.method() === 'POST') calls.push(request.url());
  });
  for (const fragment of ['', '#endpoint=https://evil.test/api&signup_id=bad&token=bad']) {
    await page.goto(`${server.origin}/verify-email.html${fragment}`);
    await page.getByText(/This link is incomplete or invalid/).waitFor();
    assert.equal(await page.getByRole('button', { name: 'Confirm my email' }).isVisible(), false);
  }
  assert.deepEqual(calls, []);
});
