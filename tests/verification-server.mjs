// Browser integration server: PostgreSQL is real; emails go to a local sink, never SES.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { verificationFixture } from './verification-fixture.mjs';

export async function startVerificationServer() {
  let fixture;
  const server = http.createServer(async (request, response) => {
    try {
      const origin = `http://127.0.0.1:${server.address().port}`;
      const url = new URL(request.url, origin);
      if (url.pathname === '/api') {
        const incoming = new Request(url, {
          method: request.method,
          headers: request.headers,
          ...(request.method !== 'GET' && request.method !== 'HEAD'
            ? { body: request, duplex: 'half' }
            : {}),
        });
        const result = await fixture.handler(incoming);
        response.writeHead(result.status, Object.fromEntries(result.headers));
        response.end(await result.text());
        return;
      }
      const paths = {
        '/': ['tests/fixtures/waitlist.html', 'text/html'],
        '/verify-email.html': ['verify-email.html', 'text/html'],
        '/scripts/verify-email.js': ['scripts/verify-email.js', 'text/javascript'],
        '/styles/verify-email.css': ['styles/verify-email.css', 'text/css'],
        '/components/reviewer-waitlist.js': ['components/reviewer-waitlist.js', 'text/javascript'],
      };
      const route = paths[url.pathname];
      if (!route) {
        response.writeHead(404);
        response.end();
        return;
      }
      let content = await readFile(new URL(`../${route[0]}`, import.meta.url), 'utf8');
      if (url.pathname === '/')
        content = content.replaceAll(
          '<reviewer-waitlist ',
          `<reviewer-waitlist endpoint="${origin}/api" `,
        );
      response.writeHead(200, { 'Content-Type': route[1], 'Cache-Control': 'no-store' });
      response.end(content);
    } catch (error) {
      response.writeHead(500);
      response.end('Local verification server failed');
    }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const origin = `http://127.0.0.1:${server.address().port}`;
  try {
    fixture = await verificationFixture({
      pageUrl: `${origin}/verify-email.html`,
      endpoint: `${origin}/api`,
    });
  } catch (error) {
    server.close();
    throw error;
  }
  return {
    ...fixture,
    origin,
    async close() {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
      await fixture.close();
    },
  };
}
