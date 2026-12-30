// Real embedded PostgreSQL plus a local mail sink; this does not prove hosted SES delivery.
import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
import {
  createHandler,
  createPostgrestRepository,
} from '../supabase/functions/reviewer-waitlist/core.mjs';
import { createEmailVerification } from '../supabase/functions/reviewer-waitlist/verification.mjs';

export async function verificationFixture({
  endpoint = 'https://project.supabase.co/functions/v1/reviewer-waitlist',
  pageUrl = 'https://denselayers.com/verify-email.html',
} = {}) {
  const db = new PGlite();
  await db.exec('create role anon; create role authenticated; create role service_role; create role authenticator;');
  for (const name of [
    '20261229150000_reviewer_waitlist.sql',
    '20261230102618_expose_waitlist_api.sql',
    '20261230150000_waitlist_email_verification.sql',
  ]) {
    await db.exec(
      await readFile(new URL(`../supabase/migrations/${name}`, import.meta.url), 'utf8'),
    );
  }
  const functions = new Set([
    'create_reviewer_waitlist_signup',
    'save_reviewer_waitlist_interests',
    'prepare_waitlist_verification',
    'mark_waitlist_verification_sent',
    'verify_waitlist_email',
  ]);
  const repository = createPostgrestRepository({
    url: 'https://database.test',
    serviceRoleKey: 'test-service-key',
    fetchImpl: async (url, init) => {
      const name = new URL(url).pathname.split('/').pop();
      if (init.headers['Content-Profile'] !== 'waitlist_api') throw new Error('RPC schema was not selected');
      if (!functions.has(name)) return Response.json({}, { status: 404 });
      const entries = Object.entries(JSON.parse(init.body));
      if (!entries.every(([key]) => /^p_[a-z_]+$/.test(key)))
        throw new Error('Invalid RPC argument');
      const argumentsSql = entries.map(([key], index) => `${key} => $${index + 1}`).join(', ');
      try {
        const value = await db.transaction(async (tx) => {
          await tx.exec('set local role service_role');
          const { rows } = await tx.query(
            `select waitlist_api.${name}(${argumentsSql}) as value`,
            entries.map(([, value]) => value),
          );
          return rows[0].value;
        });
        return Response.json(value);
      } catch (error) {
        return Response.json({ code: error.code }, { status: error.code === '42501' ? 403 : 400 });
      }
    },
  });
  const emails = [];
  const controls = { failSend: false };
  const mailer = {
    async send(message) {
      if (controls.failSend) throw new Error('Local mail delivery failed');
      emails.push(message);
    },
  };
  const verification = createEmailVerification({ repository, mailer, pageUrl, endpoint });
  const taxonomy = JSON.parse(
    await readFile(
      new URL('../supabase/functions/reviewer-waitlist/taxonomy.json', import.meta.url),
    ),
  );
  const handler = createHandler({ taxonomy, repository, verification, allowLocalhost: true });
  return {
    db,
    repository,
    verification,
    handler,
    emails,
    controls,
    async close() {
      await db.close();
    },
  };
}
