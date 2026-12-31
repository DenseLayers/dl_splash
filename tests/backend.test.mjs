import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { createHandler, createPostgrestRepository, MAX_BODY_BYTES } from '../supabase/functions/reviewer-waitlist/core.mjs';

const taxonomy = JSON.parse(await readFile(new URL('../supabase/functions/reviewer-waitlist/taxonomy.json', import.meta.url)));
const identity = {
  operation: 'create', signup_id: '11111111-1111-4111-8111-111111111111',
  update_token: '22222222-2222-4222-8222-222222222222',
  name: '  Ada Lovelace  ', email: ' ADA@example.org ', review_method: 'both', website: '',
};
const interests = {
  operation: 'save', signup_id: identity.signup_id, update_token: identity.update_token,
  revision: 1, category_ids: ['health-nutrition-food'], field_ids: ['oncology'], other_interests: ' Molecular systems ',
};
const request = (payload, headers = {}) => new Request('https://api.example.test/reviewer-waitlist', {
  method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(payload),
});

// This repository models the SQL contract for handler tests; it is not database proof.
function fixture(options = {}) {
  const rows = new Map();
  const calls = [];
  const repository = createPostgrestRepository({
    url: 'https://database.example.test', serviceRoleKey: 'private-test-key',
    fetchImpl: async (url, init) => {
      calls.push({ url: String(url), ...init });
      const data = JSON.parse(init.body);
      const existing = rows.get(data.p_signup_id);
      const isCreate = String(url).endsWith('/create_reviewer_waitlist_signup');
      if (existing && existing.p_token_hash !== data.p_token_hash || !isCreate && !existing) {
        return Response.json({ code: '42501', message: 'private database details' }, { status: 403 });
      }
      if (isCreate) {
        if (!existing) rows.set(data.p_signup_id, { ...data, p_revision: 0 });
        return Response.json(true);
      }
      if (data.p_revision > existing.p_revision) rows.set(data.p_signup_id, { ...existing, ...data });
      return Response.json(rows.get(data.p_signup_id).p_revision);
    },
  });
  return { rows, calls, handler: createHandler({ taxonomy, repository, allowedOrigins: ['https://denselayers.com'], ...options }) };
}

test('backend taxonomy exactly preserves source categories, stable IDs, labels and help', async () => {
  const source = await readFile(new URL('../components/research-field-selector.js', import.meta.url), 'utf8');
  const start = source.indexOf('const RESEARCH_GROUPS =');
  const end = source.indexOf('\nclass ResearchFieldSelector', start);
  const original = vm.runInNewContext(source.slice(start, end) + '; JSON.stringify(RESEARCH_GROUPS)');
  assert.deepEqual(taxonomy, JSON.parse(original));
  assert.equal(taxonomy.length, 8);
  assert.equal(taxonomy.flatMap(group => group.fields).length, 77);
});

test('create normalizes identity, hashes token, and exposes no private data', async () => {
  const { handler, calls, rows } = fixture();
  const response = await handler(request(identity));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, verification_sent: false });
  const row = rows.get(identity.signup_id);
  assert.equal(row.p_name, 'Ada Lovelace');
  assert.equal(row.p_email, 'ada@example.org');
  assert.equal(row.p_token_hash, createHash('sha256').update(identity.update_token).digest('hex'));
  assert.ok(!calls[0].body.includes(identity.update_token));
  assert.equal(calls[0].headers.Authorization, 'Bearer private-test-key');
  assert.equal(calls[0].headers['Content-Profile'], 'waitlist_api');
  assert.equal(response.headers.get('cache-control'), 'no-store');
});

test('same credentials retry idempotently without overwriting original identity or later interests', async () => {
  const { handler, rows } = fixture();
  await handler(request(identity));
  await handler(request(interests));
  const original = structuredClone(rows.get(identity.signup_id));
  assert.equal((await handler(request({ ...identity, name: 'Changed', email: 'other@example.org', review_method: 'human' }))).status, 200);
  assert.deepEqual(rows.get(identity.signup_id), original);
});

test('save acknowledges current revision; stale/equal revisions cannot replace newer selections in contract double', async () => {
  const { handler, rows } = fixture();
  await handler(request(identity));
  const latest = await handler(request({ ...interests, revision: 3 }));
  assert.deepEqual(await latest.json(), { ok: true, revision: 3 });
  const original = structuredClone(rows.get(identity.signup_id));
  for (const revision of [1, 2, 3]) {
    const response = await handler(request({ ...interests, revision, category_ids: [], field_ids: [], other_interests: '' }));
    assert.deepEqual(await response.json(), { ok: true, revision: 3 });
    assert.deepEqual(rows.get(identity.signup_id), original);
  }
  const response = await handler(request({ ...interests, revision: 4, category_ids: [], field_ids: [], other_interests: '' }));
  assert.deepEqual(await response.json(), { ok: true, revision: 4 });
  assert.deepEqual(rows.get(identity.signup_id).p_field_ids, []);
});

test('wrong credentials and missing signup yield same generic rejection; unrelated signup isolated', async () => {
  const { handler, rows } = fixture();
  await handler(request(identity));
  const original = structuredClone(rows.get(identity.signup_id));
  const wrongToken = '33333333-3333-4333-8333-333333333333';
  for (const payload of [
    { ...identity, update_token: wrongToken },
    { ...interests, update_token: wrongToken },
    { ...interests, signup_id: '44444444-4444-4444-8444-444444444444' },
  ]) {
    const response = await handler(request(payload));
    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), { ok: false, error: 'This signup could not be updated.' });
    assert.deepEqual(rows.get(identity.signup_id), original);
  }
  const response = await handler(request({ ...identity, signup_id: '44444444-4444-4444-8444-444444444444', update_token: wrongToken }));
  assert.equal(response.status, 200);
  assert.equal(rows.size, 2, 'duplicate email in a different session is allowed');
});

test('identity validation rejects missing, malformed, oversized and honeypot values before storage', async () => {
  const { handler, calls } = fixture();
  for (const payload of [null, [], 1, {},
    { ...identity, signup_id: { toString: null } }, { ...identity, update_token: 'invalid' },
    { ...identity, name: '' }, { ...identity, name: 'x'.repeat(121) }, { ...identity, name: 'Ada\nLovelace' },
    { ...identity, email: 'a@@example.org' }, { ...identity, email: 'a\0@example.org' }, { ...identity, email: 'x'.repeat(255) },
    { ...identity, review_method: 'agent' }, { ...identity, website: 'https://bot.test' },
  ]) {
    assert.equal((await handler(request(payload))).status, 400, JSON.stringify(payload));
  }
  assert.equal(calls.length, 0);
});

test('save validates safe positive revisions, known independent category/field IDs, duplicates and text bounds', async () => {
  const { handler, calls } = fixture();
  for (const payload of [
    { ...interests, revision: 0 }, { ...interests, revision: -1 }, { ...interests, revision: 1.5 },
    { ...interests, revision: Number.MAX_SAFE_INTEGER + 1 }, { ...interests, revision: '1' },
    { ...interests, category_ids: ['invented'] }, { ...interests, category_ids: [null] },
    { ...interests, category_ids: ['medicine-clinical', 'medicine-clinical'] },
    { ...interests, field_ids: ['invented'] }, { ...interests, field_ids: ['oncology', 'oncology'] },
    { ...interests, field_ids: 'oncology' }, { ...interests, other_interests: null },
    { ...interests, other_interests: 'x'.repeat(4001) }, { ...interests, other_interests: '\0' },
  ]) assert.equal((await handler(request(payload))).status, 400, JSON.stringify(payload));
  assert.equal(calls.length, 0);
  await handler(request(identity));
  assert.equal((await handler(request({ ...interests, revision: Number.MAX_SAFE_INTEGER, category_ids: [], field_ids: ['oncology'] }))).status, 200);
});

test('CORS reflects exact configured origins, blocks others and permits localhost only explicitly', async () => {
  const { handler, calls } = fixture();
  for (const origin of ['https://evil.test', 'https://denselayers.com.evil.test', 'null', 'http://localhost:8000']) {
    const response = await handler(request(identity, { Origin: origin }));
    assert.equal(response.status, 403);
    assert.equal(response.headers.get('access-control-allow-origin'), null);
  }
  assert.equal(calls.length, 0);
  const preflight = await handler(new Request('https://api.test', { method: 'OPTIONS', headers: { Origin: 'https://denselayers.com' } }));
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-origin'), 'https://denselayers.com');
  assert.equal(preflight.headers.get('vary'), 'Origin');
  for (const origin of ['http://localhost:8080', 'http://127.0.0.1:8000', 'http://[::1]:8000']) {
    const response = await fixture({ allowLocalhost: true }).handler(request(identity, { Origin: origin }));
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('access-control-allow-origin'), origin);
  }
});

test('rejects wrong methods, content types, malformed JSON and invalid UTF8', async () => {
  const { handler, calls } = fixture();
  assert.equal((await handler(new Request('https://api.test'))).status, 405);
  assert.equal((await handler(request(identity, { 'Content-Type': 'text/plain' }))).status, 415);
  for (const body of ['{', new Uint8Array([0xff, 0xfe])]) {
    const response = await handler(new Request('https://api.test', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }));
    assert.equal(response.status, 400);
  }
  assert.equal(calls.length, 0);
});

test('bounds both declared content length and actual streamed bytes', async () => {
  const { handler, calls } = fixture();
  assert.equal((await handler(request(identity, { 'Content-Length': String(MAX_BODY_BYTES + 1) }))).status, 413);
  let cancelled = false;
  const stream = new ReadableStream({
    start(controller) { controller.enqueue(new Uint8Array(MAX_BODY_BYTES)); controller.enqueue(new Uint8Array(1)); },
    cancel() { cancelled = true; },
  });
  const response = await handler(new Request('https://api.test', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': '1' }, body: stream, duplex: 'half',
  }));
  assert.equal(response.status, 413);
  assert.equal(cancelled, true);
  assert.equal(calls.length, 0);
});

test('unfinished stream times out and cancels its reader', async () => {
  let cancelled = false;
  const { handler } = fixture({ bodyTimeoutMs: 10 });
  const response = await handler(new Request('https://api.test', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: new ReadableStream({ cancel() { cancelled = true; } }), duplex: 'half',
  }));
  assert.equal(response.status, 408);
  assert.equal(cancelled, true);
});

test('missing configuration fails closed and database failure details never reach response', async () => {
  const missing = createHandler({ taxonomy, repository: null });
  assert.equal((await missing(request(identity))).status, 503);
  assert.throws(() => createPostgrestRepository({}), /Missing private/);
  for (const databaseResponse of [new Response('private-secret SQL', { status: 500 }), Response.json({ private: 'data' })]) {
    const repository = createPostgrestRepository({ url: 'https://database.test', serviceRoleKey: 'secret', fetchImpl: async () => databaseResponse });
    const response = await createHandler({ taxonomy, repository })(request(identity));
    assert.equal(response.status, 503);
    assert.ok(!(await response.text()).includes('private'));
  }
});

test('database timeout is passed to fetch and maps to retryable generic failure', async () => {
  const repository = createPostgrestRepository({
    url: 'https://database.test', serviceRoleKey: 'secret', timeoutMs: 10,
    fetchImpl: (_, init) => new Promise((resolve, reject) => {
      init.signal.addEventListener('abort', () => reject(init.signal.reason));
      // Node timeout signals do not keep the process alive by themselves.
      setTimeout(resolve, 20);
    }),
  });
  const response = await createHandler({ taxonomy, repository })(request(identity));
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { ok: false, error: 'Could not save your information. Try again.' });
});
