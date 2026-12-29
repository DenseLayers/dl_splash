// Local component-integration harness. File-backed storage is NOT Supabase proof.
import http from 'node:http';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHandler } from '../supabase/functions/reviewer-waitlist/core.mjs';

export async function startServer(port = 0) {
  const directory = await mkdtemp(join(tmpdir(), 'reviewer-waitlist-'));
  const file = join(directory, 'registrations.json');
  await writeFile(file, '{}');
  const controls = { createDelay: 0, saveDelay: 0, failCreate: false, failSave: false, loseCreateResponse: false };
  let queue = Promise.resolve();
  async function transaction(action) {
    const task = queue.then(async () => {
      const rows = JSON.parse(await readFile(file, 'utf8'));
      const result = action(rows);
      await writeFile(file, JSON.stringify(rows));
      return result;
    });
    queue = task.catch(() => {});
    return task;
  }
  const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
  const repository = {
    async create(data) {
      await pause(controls.createDelay);
      if (controls.failCreate) throw new Error('Test storage unavailable');
      await transaction(rows => {
        if (rows[data.signup_id] && rows[data.signup_id].token_hash !== data.token_hash) throw new Error('Unauthorized');
        rows[data.signup_id] ??= { ...data, revision: 0, category_ids: [], field_ids: [], other_interests: '' };
      });
    },
    async save(data) {
      await pause(controls.saveDelay);
      if (controls.failSave) throw new Error('Test storage unavailable');
      return transaction(rows => {
        const row = rows[data.signup_id];
        if (!row || row.token_hash !== data.token_hash) throw new Error('Unauthorized');
        if (data.revision > row.revision) Object.assign(row, data);
        return row.revision;
      });
    },
  };
  const taxonomy = JSON.parse(await readFile(new URL('../supabase/functions/reviewer-waitlist/taxonomy.json', import.meta.url)));
  const handler = createHandler({ taxonomy, repository, allowLocalhost: true });
  const server = http.createServer(async (request, response) => {
    try {
      const origin = `http://127.0.0.1:${server.address().port}`;
      const url = new URL(request.url, origin);
      if (url.pathname === '/api') {
        const incoming = new Request(url, { method: request.method, headers: request.headers,
          ...(request.method !== 'GET' && request.method !== 'HEAD' ? { body: request, duplex: 'half' } : {}) });
        const result = await handler(incoming);
        if (controls.loseCreateResponse) {
          controls.loseCreateResponse = false;
          response.writeHead(200, { 'Content-Type': 'application/json' });
          response.end('{');
          return;
        }
        response.writeHead(result.status, Object.fromEntries(result.headers));
        response.end(await result.text());
        return;
      }
      const paths = {
        '/': new URL('./fixtures/waitlist.html', import.meta.url),
        '/components/reviewer-waitlist.js': new URL('../components/reviewer-waitlist.js', import.meta.url),
      };
      if (!paths[url.pathname]) { response.writeHead(404); response.end(); return; }
      response.setHeader('Content-Type', url.pathname.endsWith('.js') ? 'text/javascript' : 'text/html');
      response.setHeader('Cache-Control', 'no-store');
      response.end(await readFile(paths[url.pathname]));
    } catch {
      response.writeHead(500);
      response.end('Test server failed');
    }
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', resolve); });
  const origin = `http://127.0.0.1:${server.address().port}`;
  return {
    origin, controls,
    async rows() { await queue; return JSON.parse(await readFile(file, 'utf8')); },
    async close() { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); await queue; await rm(directory, { recursive: true }); },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const server = await startServer(Number(process.env.PORT || 8001));
  console.log(`Isolated preview: ${server.origin}/?endpoint=${encodeURIComponent(server.origin + '/api')}`);
  console.log('Uses temporary local file storage, not Supabase. Existing site files are untouched.');
  process.on('SIGINT', async () => { await server.close(); process.exit(); });
}
