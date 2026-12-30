import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { verificationFixture } from './verification-fixture.mjs';
import { createHandler } from '../supabase/functions/reviewer-waitlist/core.mjs';
import { createEmailVerification } from '../supabase/functions/reviewer-waitlist/verification.mjs';
import { createSesMailer } from '../supabase/functions/reviewer-waitlist/ses.mjs';
import { Readable } from 'node:stream';
import { readFile } from 'node:fs/promises';

const identity = () => ({
  operation: 'create',
  signup_id: randomUUID(),
  update_token: randomUUID(),
  name: 'Ada Lovelace',
  email: 'ada@example.org',
  review_method: 'both',
  website: '',
});
const request = (payload) =>
  new Request('https://project.supabase.co/functions/v1/reviewer-waitlist', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
async function fixture(t) {
  const setup = await verificationFixture();
  t.after(() => setup.close());
  return setup;
}
function confirmation(email) {
  const link = new URL(email.link);
  assert.equal(link.search, '');
  const params = new URLSearchParams(link.hash.slice(1));
  return {
    operation: 'verify',
    signup_id: params.get('signup_id'),
    verification_token: params.get('token'),
  };
}

test('signup sends to stored email, remains unverified, retries safely, then consumes a single-use token', async (t) => {
  const { handler, db, emails, repository } = await fixture(t);
  const signup = identity();
  assert.equal((await handler(request(signup))).status, 200);
  assert.equal(emails.length, 1);
  let row = (await db.query('select * from public.reviewer_waitlist')).rows[0];
  assert.equal(row.email_verified_at, null);
  assert.equal(row.verification_token_hash.length, 64);
  const tokenHash = row.verification_token_hash;
  assert.equal(emails[0].email, signup.email);
  const payload = confirmation(emails[0]);
  assert.notEqual(row.verification_token_hash, payload.verification_token);
  assert.notEqual(payload.verification_token, signup.update_token);
  const expiry = new Date(row.verification_expires_at) - new Date(row.verification_requested_at);
  assert.ok(Math.abs(expiry - 24 * 60 * 60 * 1000) < 1000);
  assert.equal((await handler(request({ ...signup, email: 'changed@example.org' }))).status, 200);
  assert.equal(emails.length, 1, 'retry does not send again inside the cooldown');
  await db.exec(
    "update public.reviewer_waitlist set verification_requested_at = now() - interval '61 seconds'",
  );
  assert.equal((await handler(request(signup))).status, 200);
  assert.equal(
    emails.length,
    1,
    'acknowledged creation retries do not resend outside the cooldown either',
  );
  assert.equal((await handler(request(payload))).status, 200);
  row = (await db.query('select * from public.reviewer_waitlist')).rows[0];
  assert.ok(row.email_verified_at);
  assert.equal(row.verification_token_hash, null);
  assert.equal(row.verification_expires_at, null);
  assert.equal(
    await repository.markVerificationSent({
      signup_id: signup.signup_id,
      verification_token_hash: tokenHash,
    }),
    true,
    'confirmation before the sender acknowledgement is safe',
  );
  assert.equal((await handler(request(payload))).status, 400, 'used link cannot be replayed');
  assert.equal(
    (
      await handler(
        request({
          operation: 'resend',
          signup_id: signup.signup_id,
          update_token: signup.update_token,
        }),
      )
    ).status,
    200,
  );
  assert.equal(emails.length, 1, 'verified address is not sent another email');
});

test('storage-only signup works without an email sender, and existing links still verify', async (t) => {
  const { handler, repository, db, emails } = await fixture(t);
  const storageOnly = createHandler({ taxonomy: [], repository });
  const signup = identity();
  const response = await storageOnly(request(signup));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, verification_sent: false });
  assert.equal((await db.query('select count(*) from public.reviewer_waitlist')).rows[0].count, 1);
  assert.equal(emails.length, 0);
  await handler(request(signup));
  assert.equal(emails.length, 1);
  assert.equal((await storageOnly(request(confirmation(emails[0])))).status, 200);
  assert.ok(
    (await db.query('select email_verified_at from public.reviewer_waitlist')).rows[0]
      .email_verified_at,
  );
});

test('expired, malformed and wrong tokens cannot verify; interest saves do not verify or send email', async (t) => {
  const { handler, db, emails } = await fixture(t);
  const signup = identity();
  await handler(request(signup));
  const payload = confirmation(emails[0]);
  for (const candidate of [
    { ...payload, verification_token: randomUUID() },
    { ...payload, signup_id: randomUUID() },
    { ...payload, verification_token: signup.update_token },
    { ...payload, verification_token: '' },
    { ...payload, signup_id: "'; drop table public.reviewer_waitlist; --" },
  ])
    assert.equal((await handler(request(candidate))).status, 400);
  await db.query(
    "update public.reviewer_waitlist set verification_expires_at = now() - interval '1 second'",
  );
  assert.equal((await handler(request(payload))).status, 400);
  const response = await handler(
    request({
      operation: 'save',
      signup_id: signup.signup_id,
      update_token: signup.update_token,
      revision: 1,
      category_ids: ['climate-science'],
      field_ids: ['oncology'],
      other_interests: 'Message',
    }),
  );
  assert.equal(response.status, 200);
  const row = (await db.query('select * from public.reviewer_waitlist')).rows[0];
  assert.equal(row.email_verified_at, null);
  assert.deepEqual(row.field_ids, ['oncology']);
  assert.equal(emails.length, 1);
});

test('resend requires update credentials, uses stored recipient, rotates links, and rate-limits across signup IDs', async (t) => {
  const { handler, db, emails } = await fixture(t);
  const signup = identity();
  await handler(request(signup));
  const firstLink = confirmation(emails[0]);
  const resend = {
    operation: 'resend',
    signup_id: signup.signup_id,
    update_token: signup.update_token,
  };
  assert.equal((await handler(request({ ...resend, update_token: randomUUID() }))).status, 403);
  let response = await handler(request(resend));
  assert.equal(response.status, 429);
  assert.equal(response.headers.get('retry-after'), '60');
  response = await handler(request({ ...identity(), email: signup.email }));
  assert.equal(response.status, 200, 'mailbox cooldown must not block storing another signup');
  assert.equal((await response.json()).verification_sent, false);
  assert.equal(emails.length, 1);
  await db.exec(
    "update public.reviewer_waitlist set verification_requested_at = now() - interval '61 seconds'",
  );
  assert.equal((await handler(request({ ...resend, email: 'attacker@example.org' }))).status, 200);
  assert.equal(emails[1].email, signup.email);
  assert.equal((await handler(request(firstLink))).status, 400, 'resend invalidates old link');
  await db.exec(
    "update public.reviewer_waitlist set verification_requested_at = now() - interval '61 seconds'",
  );
  assert.equal((await handler(request(resend))).status, 200);
  await db.exec(
    "update public.reviewer_waitlist set verification_requested_at = now() - interval '61 seconds'",
  );
  const throttledSignup = await handler(request({ ...identity(), email: signup.email }));
  assert.equal(throttledSignup.status, 200);
  assert.equal((await throttledSignup.json()).verification_sent, false);
  assert.equal(emails.length, 3, 'maximum three verification attempts per mailbox per UTC day');
  assert.equal((await handler(request(confirmation(emails[2])))).status, 200);
});

test('delivery failure still acknowledges stored signup without claiming email was sent; retry can recover', async (t) => {
  const { handler, db, emails, controls } = await fixture(t);
  const signup = identity();
  controls.failSend = true;
  let response = await handler(request(signup));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, verification_sent: false });
  assert.equal((await db.query('select count(*) from public.reviewer_waitlist')).rows[0].count, 1);
  assert.equal(
    (await handler(request(signup))).status,
    200,
    'retry acknowledges the saved signup independently of email delivery',
  );
  controls.failSend = false;
  await db.exec(
    "update public.reviewer_waitlist set verification_requested_at = now() - interval '61 seconds'",
  );
  assert.equal((await handler(request(signup))).status, 200);
  assert.equal(emails.length, 1);
  assert.equal((await handler(request(confirmation(emails[0])))).status, 200);
});

test('daily cost ceiling applies across different email addresses', async (t) => {
  const { handler, db, emails } = await fixture(t);
  await handler(request(identity()));
  await db.exec(
    "update public.reviewer_waitlist set verification_send_count = 1000, verification_requested_at = now() - interval '61 seconds'",
  );
  const response = await handler(request({ ...identity(), email: 'another@example.org' }));
  assert.equal(response.status, 200);
  assert.equal((await response.json()).verification_sent, false);
  assert.equal(emails.length, 1);
});

test('verification SQL permissions and existing database contract run against PostgreSQL', async (t) => {
  const { db } = await fixture(t);
  for (const role of ['anon', 'authenticated', 'service_role']) {
    for (const name of [
      'prepare_waitlist_verification(uuid,text,text,boolean)',
      'mark_waitlist_verification_sent(uuid,text)',
      'verify_waitlist_email(uuid,text)',
    ]) {
      const result = await db.query('select has_function_privilege($1, $2, $3) as allowed', [
        role,
        `public.${name}`,
        'EXECUTE',
      ]);
      assert.equal(result.rows[0].allowed, role === 'service_role');
    }
  }
  const sql = (await readFile(new URL('./backend.database.sql', import.meta.url), 'utf8'))
    .split('\n')
    .filter((line) => !line.startsWith('\\'))
    .join('\n');
  await db.exec(sql);
});

test('isolated API exposes only service-callable invoker functions and no tables', async t => {
  const { db } = await fixture(t);
  const schema = (await db.query("select count(*) as count from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='waitlist_api' and c.relkind in ('r','v','m','f','p')")).rows[0];
  assert.equal(schema.count, 0);
  const functions = (await db.query("select p.oid::text as oid, p.prosecdef from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='waitlist_api'")).rows;
  assert.equal(functions.length, 5);
  for (const role of ['anon', 'authenticated', 'service_role']) {
    assert.equal((await db.query("select has_schema_privilege($1, 'waitlist_api', 'USAGE') as allowed", [role])).rows[0].allowed, role === 'service_role');
    for (const fn of functions) {
      assert.equal(fn.prosecdef, false);
      assert.equal((await db.query("select has_function_privilege($1, $2::oid, 'EXECUTE') as allowed", [role, fn.oid])).rows[0].allowed, role === 'service_role');
    }
  }
  assert.equal((await db.query("select cfg from pg_db_role_setting s cross join lateral unnest(s.setconfig) cfg where s.setrole='authenticator'::regrole and cfg like 'pgrst.db_schemas=%'")).rows[0].cfg, 'pgrst.db_schemas=waitlist_api');
});

test('verification configuration rejects unsafe links and missing sender credentials', () => {
  assert.throws(() => createSesMailer({}), /SES configuration/);
  assert.throws(
    () =>
      createSesMailer({
        region: 'us-east-1',
        accessKeyId: 'test',
        secretAccessKey: 'test',
        fromEmail: 'bad\naddress@example.org',
      }),
    /SES configuration/,
  );
  for (const pageUrl of [
    'http://evil.test/verify',
    'javascript:alert(1)',
    'https://user:password@example.org/verify',
    'https://example.org/verify?token=leak',
  ]) {
    assert.throws(() =>
      createEmailVerification({
        repository: {},
        mailer: {},
        pageUrl,
        endpoint: 'https://project.supabase.co/functions/v1/reviewer-waitlist',
      }),
    );
  }
});

test('official SES client sends expected request and fails on rejected/unacknowledged email', async () => {
  const captured = [];
  let reject = false;
  let acknowledge = true;
  const mailer = createSesMailer({
    region: 'us-east-1',
    accessKeyId: 'AKIATEST',
    secretAccessKey: 'test-secret',
    fromEmail: 'waitlist@example.org',
    // SES wire-contract test only: no email is delivered.
    requestHandler: {
      async handle(request) {
        captured.push(request);
        return {
          response: {
            statusCode: reject ? 400 : 200,
            headers: { 'content-type': 'application/json' },
            body: Readable.from([
              JSON.stringify(
                reject
                  ? { message: 'Rejected', __type: 'MessageRejected' }
                  : acknowledge
                    ? { MessageId: 'ses-test-id' }
                    : {},
              ),
            ]),
          },
        };
      },
    },
  });
  await mailer.send({
    email: 'ada@example.org',
    link: 'https://denselayers.com/verify-email.html#secret',
  });
  const request = captured[0];
  assert.equal(request.hostname, 'email.us-east-1.amazonaws.com');
  assert.equal(request.method, 'POST');
  assert.equal(request.path, '/v2/email/outbound-emails');
  assert.ok(request.headers.authorization);
  const body = JSON.parse(new TextDecoder().decode(request.body));
  assert.equal(body.FromEmailAddress, 'waitlist@example.org');
  assert.deepEqual(body.Destination.ToAddresses, ['ada@example.org']);
  assert.match(body.Content.Simple.Body.Text.Data, /24 hours/);
  assert.match(
    body.Content.Simple.Body.Text.Data,
    /https:\/\/denselayers.com\/verify-email.html#secret/,
  );
  reject = true;
  await assert.rejects(mailer.send({ email: 'ada@example.org', link: 'https://example.org' }));
  reject = false;
  acknowledge = false;
  await assert.rejects(mailer.send({ email: 'ada@example.org', link: 'https://example.org' }));
  assert.equal(captured.length, 3, 'no automatic retries can multiply email sends');
});
