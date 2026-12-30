// Opt-in integration test: emails the configured test address and deletes its generated signup.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
const exec = promisify(execFile);

test('live Supabase persists signup/interests, isolates credentials, and rejects stale saves', {
  skip: process.env.WAITLIST_LIVE_TEST !== '1' ? 'Set WAITLIST_LIVE_TEST=1, WAITLIST_ENDPOINT, WAITLIST_DATABASE_URL and WAITLIST_TEST_EMAIL to run against a test project.' : false,
}, async t => {
  const endpoint = process.env.WAITLIST_ENDPOINT;
  const database = process.env.WAITLIST_DATABASE_URL;
  const email = process.env.WAITLIST_TEST_EMAIL;
  assert.ok(endpoint && database && email, 'A deployed function, database connection, and WAITLIST_TEST_EMAIL inbox or SES simulator address are required.');
  assert.ok(/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) && !email.endsWith('.invalid'), 'Use an inbox you control or an SES simulator address.');
  const signup_id = randomUUID();
  const update_token = randomUUID();
  const query = async sql => {
    const { stdout } = await exec('psql', ['-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', '-c', sql], {
      env: { ...process.env, PGDATABASE: database }, maxBuffer: 1024 * 1024,
    });
    return stdout.trim();
  };
  const send = async body => {
    const response = await fetch(endpoint, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body), signal:AbortSignal.timeout(20000) });
    return { status:response.status, body:await response.json() };
  };
  t.after(async () => { await query(`delete from public.reviewer_waitlist where signup_id = '${signup_id}'::uuid`); });
  const identity = { operation:'create', signup_id, update_token, name:'Waitlist integration test', email, review_method:'both', website:'' };
  assert.equal((await send(identity)).status,200);
  assert.equal((await send(identity)).status,200);
  assert.equal(await query(`select count(*) from public.reviewer_waitlist where signup_id = '${signup_id}'::uuid`),'1');
  const selection = { operation:'save', signup_id, update_token, category_ids:['climate-science'], field_ids:['oncology'], other_interests:'Integration test', revision:1 };
  assert.equal((await send(selection)).status,200);
  const results = await Promise.all([
    send({ ...selection, revision:3, other_interests:'Newest' }),
    send({ ...selection, revision:2, other_interests:'Older' }),
  ]);
  assert.ok(results.every(result=>result.status===200));
  const wrong = await send({ ...selection, revision:4, update_token:randomUUID(), other_interests:'Must not be saved' });
  assert.equal(wrong.status,403);
  const stored = JSON.parse(await query(`select row_to_json(r) from (select name,email,review_method,category_ids,field_ids,other_interests,revision from public.reviewer_waitlist where signup_id = '${signup_id}'::uuid) r`));
  assert.equal(stored.name,identity.name);
  assert.equal(stored.email,identity.email);
  assert.equal(stored.review_method,'both');
  assert.deepEqual(stored.category_ids,['climate-science']);
  assert.deepEqual(stored.field_ids,['oncology']);
  assert.equal(stored.other_interests,'Newest');
  assert.equal(stored.revision,3);
});
