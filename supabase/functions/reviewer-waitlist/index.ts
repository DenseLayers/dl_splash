import { createHandler, createPostgrestRepository } from './core.mjs';
import taxonomy from './taxonomy.json' with { type: 'json' };

// These values belong only to the edge environment, never the browser bundle.
let repository = null;
try {
  repository = createPostgrestRepository({
    url: Deno.env.get('SUPABASE_URL'),
    serviceRoleKey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
  });
} catch {
  // The handler returns a real unavailable status when configuration is missing.
}

Deno.serve(createHandler({
  taxonomy,
  repository,
  allowedOrigins: (Deno.env.get('REVIEWER_WAITLIST_ALLOWED_ORIGINS') ?? '').split(',').map(value => value.trim()).filter(Boolean),
  allowLocalhost: Deno.env.get('REVIEWER_WAITLIST_ALLOW_LOCALHOST') === 'true',
}));
