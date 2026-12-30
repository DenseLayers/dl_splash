import { createHandler, createPostgrestRepository } from './core.mjs';
import { createEmailVerification } from './verification.mjs';
import { createSesMailer } from './ses.mjs';
import taxonomy from './taxonomy.json' with { type: 'json' };

// These values belong only to the edge environment, never the browser bundle.
let repository = null;
let verification = null;
try {
  repository = createPostgrestRepository({
    url: Deno.env.get('SUPABASE_URL'),
    serviceRoleKey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
  });
} catch {
  // Missing database configuration still makes signup unavailable.
}

try {
  const mailer = createSesMailer({
    region: Deno.env.get('AWS_REGION'),
    accessKeyId: Deno.env.get('AWS_ACCESS_KEY_ID'),
    secretAccessKey: Deno.env.get('AWS_SECRET_ACCESS_KEY'),
    sessionToken: Deno.env.get('AWS_SESSION_TOKEN'),
    fromEmail: Deno.env.get('SES_FROM_EMAIL'),
  });
  verification = createEmailVerification({
    repository,
    mailer,
    pageUrl: Deno.env.get('WAITLIST_VERIFICATION_PAGE_URL'),
    endpoint: `${Deno.env.get('SUPABASE_URL')}/functions/v1/reviewer-waitlist`,
  });
} catch {
  // Email delivery is optional; keep database-backed signup available.
}

Deno.serve(
  createHandler({
    taxonomy,
    repository,
    verification,
    allowedOrigins: (Deno.env.get('REVIEWER_WAITLIST_ALLOWED_ORIGINS') ?? '')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean),
    allowLocalhost: Deno.env.get('REVIEWER_WAITLIST_ALLOW_LOCALHOST') === 'true',
  }),
);
