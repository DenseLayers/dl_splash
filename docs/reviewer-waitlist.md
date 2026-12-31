# Reviewer waitlist and email verification

The existing Supabase table stores registrations and research interests. A
Supabase Edge Function sends verification emails through Amazon SES. A signup
is confirmed only when `email_verified_at` is set.

## Local preview

```sh
npm ci
npm run preview:waitlist
```

Open [the front page](http://127.0.0.1:8001/index.html). Without an
`endpoint` attribute, the widget runs entirely in memory: no registration,
email, or interest data leaves the browser. Refreshing resets the form.

## AWS setup

Use an AWS account, an SES Region, and a domain whose DNS you control.

1. In SES, verify `denselayers.org` in your chosen Region. Add the DKIM records
   SES supplies to your domain's DNS. Set `SES_FROM_EMAIL` to an address on that
   verified domain.
2. Request SES production access for transactional email. Sandbox accounts can
   send only to verified recipients or the SES mailbox simulator, with a limit
   of 200 messages per 24 hours and one message per second. Production access
   and sending quotas are regional. See [AWS production-access instructions](https://docs.aws.amazon.com/ses/latest/dg/request-production-access.html).
3. Create a dedicated IAM access key with only `ses:SendEmail` permission for
   the verified identity. Replace `REGION` and `ACCOUNT_ID` in this policy:

   ```json
   {
     "Version": "2012-10-17",
     "Statement": [{
       "Effect": "Allow",
       "Action": "ses:SendEmail",
       "Resource": "arn:aws:ses:REGION:ACCOUNT_ID:identity/denselayers.org",
       "Condition": {
         "StringEquals": { "ses:FromAddress": "waitlist@denselayers.org" }
       }
     }]
   }
   ```

4. Use SES à-la-carte pricing for usage-based charges. Dedicated IPs, Pro, and
   Enterprise are unnecessary for this integration. Review your account's
   selected pricing plan rather than assuming the default. See [AWS pricing](https://aws.amazon.com/ses/pricing/).

The SDK sends one plain-text message to one recipient per request. It makes no
automatic retries. SES acceptance means the message was queued, not that it
reached an inbox. Check SES delivery, bounce, and complaint metrics during the
live rollout.

## Supabase deployment

These steps change the hosted database and send real email once the frontend
is connected. The local tests do neither.

1. Apply both migrations in chronological order to project
   `jurnovjbirwnjohvpewv`:

   - `supabase/migrations/20261229150000_reviewer_waitlist.sql`
   - `supabase/migrations/20261230150000_waitlist_email_verification.sql`

   If the first migration is already applied, apply only the second. Existing
   registrations remain unverified; the migration does not send them email.

2. Copy `.env.example` to `.env` and fill in your AWS credentials, verified
   sender, Region, and public verification-page URL. Configure exact allowed
   origins, separated by commas if needed. Keep localhost disabled in production.
   The deployed runtime supplies `SUPABASE_URL` and
   `SUPABASE_SERVICE_ROLE_KEY` automatically.

3. Set the secrets and deploy the function:

   ```sh
   supabase secrets set --env-file .env --project-ref jurnovjbirwnjohvpewv
   supabase functions deploy reviewer-waitlist \
     --project-ref jurnovjbirwnjohvpewv --no-verify-jwt
   ```

   The function's `deno.json` pins the official AWS SDK. Missing database
   configuration makes signup unavailable. Missing SES or verification-URL
   configuration disables email delivery while signup and interest storage
   remain available.
   Privileged credentials never belong in HTML, browser JavaScript, or Git.

4. Publish `verify-email.html`, `styles/verify-email.css`, and
   `scripts/verify-email.js` at those paths relative to the homepage. `WAITLIST_VERIFICATION_PAGE_URL` must point to this
   page on an allowed origin. The page accepts the standard Supabase function
   hostname; localhost `/api` URLs are accepted only when the page itself runs
   on localhost for integration tests.

5. Connect the widget after the function and verification page are available:

   ```html
   <reviewer-waitlist
     endpoint="https://jurnovjbirwnjohvpewv.supabase.co/functions/v1/reviewer-waitlist">
   </reviewer-waitlist>
   ```

   `index.html` is connected to this endpoint. To run the frontend-only
   preview, remove its `endpoint` attribute; the isolated browser-test fixture
   also runs without an endpoint.

## Signup flow

1. The browser generates a signup ID and a private update token. It submits
   name, email, and Human / AI agent / Both to the function.
2. The function saves an unverified registration, reserves a verification
   attempt, and tries to submit a confirmation email to SES. A committed
   database write is signup success even when email is unconfigured, throttled,
   or fails. The response reports `verification_sent`; the browser only asks
   visitors to check their inbox when that flag is true. A failed database
   request or ambiguous response keeps
   the same identity and credentials for a safe retry.
3. The visitor selects optional broad categories, specific fields, and a
   message. Clicking Save persists those interests on the same row. Interests
   are saved independently of email verification; no autosave is used.
4. The email link opens `verify-email.html`. Its token is in the URL fragment,
   so it is excluded from HTTP access logs and referrer headers. The page
   removes it from the address bar and keeps it only in memory.
5. Clicking **Confirm my email** consumes the token and sets
   `email_verified_at`. Opening the link alone makes no verification request,
   which avoids consuming it when an email scanner follows links. Confirmation
   works in a different browser or device from the original signup.

Verification links expire after 24 hours and work once. A resend replaces the
previous link. Only hashes of verification and update tokens are stored.
Neither token appears in an API response. The verification token cannot save
interests, and the update token cannot verify an email.

The final widget screen provides **Resend confirmation email**. It requires
that signup's update token and always uses the stored recipient address.
Refreshing the signup page loses that credential; the visitor can open their
email link or submit a new signup. Duplicate emails across separate signup
sessions remain separate rows, preserving the original database behavior.
There is no migration-wide verification of existing registrations.

## Delivery limits and failure handling

The database serializes email reservations and enforces:

- At least 60 seconds between attempts to the same normalized email address.
- At most three attempts per email address per UTC day, across all signup IDs.
- At most 1,000 attempts in total per UTC day, to bound SES sending costs.

These limits are defined in the verification migration; change them through a
reviewed migration if legitimate traffic needs more capacity. Failed delivery
attempts also consume an allowance. The limits do not cap Supabase execution,
request traffic, or storage costs, and do not replace SES's own sending quotas.

Retries of an acknowledged, unexpired signup do not resend email. Explicit
resends are rate-limited. A 429 response includes `Retry-After` in seconds.
An email failure leaves the signup stored and unverified. Explicit resend
requests still return email-delivery errors. A failed signup database write
returns an error; it never shows success. Database commits and SES delivery cannot be one atomic
transaction: an interrupted send can still arrive, and retrying may eventually
send another email. The application does not claim exactly-once delivery.

## API operations

All operations use JSON `POST` requests to `/functions/v1/reviewer-waitlist`.
Allowed browser origins are enforced through CORS; CORS is not authentication.
The deployment has JWT verification disabled so visitors can sign up publicly.

| Operation | Required fields | Success |
| --- | --- | --- |
| `create` | `signup_id`, `update_token`, `name`, `email`, `review_method`, `website: ""` | `{ "ok": true, "verification_sent": true/false }` once the row is stored; email failure does not fail signup |
| `save` | `signup_id`, `update_token`, positive `revision`, `category_ids`, `field_ids`, `other_interests` | `{ "ok": true, "revision": n }` |
| `resend` | `signup_id`, `update_token` | `{ "ok": true }` after an accepted send, or for an already verified signup |
| `verify` | `signup_id`, `verification_token` | `{ "ok": true }` only when a valid token is consumed |

Malformed input returns 400, rejected update credentials 403, oversized bodies
413, unsupported content types 415, mail throttling 429, and unavailable
services 503. Invalid, expired, and consumed verification tokens all return 400.
Interest saves retain the original revision ordering protection.

## Export confirmed registrations

Browser roles and the service role have no direct table access. The function
uses restricted SQL functions; inspect/export records as a database owner in
the Supabase SQL editor:

```sql
select signup_id, name, email, review_method, category_ids, field_ids,
       other_interests, email_verified_at, created_at, updated_at
from public.reviewer_waitlist
where email_verified_at is not null
order by created_at desc;
```

Export the result as CSV and deduplicate emails before sending launch
announcements. Exclude token hashes. Use `email_verified_at is null` to inspect
pending registrations. Both frontend and backend preserve all eight original
categories and 77 field IDs; taxonomy tests guard their parity.

## Verification

```sh
npm ci
npm test
WAITLIST_BROWSER_CHANNEL=chrome npm run test:browser
deno check --config supabase/functions/reviewer-waitlist/deno.json \
  supabase/functions/reviewer-waitlist/index.ts
```

`npm test` includes the existing backend contract tests, real embedded
PostgreSQL migrations and permissions, token expiry/replay/resend tests, and
an official-SDK SES wire-contract test. `npm run test:browser` covers the
frontend-only preview and the connected flow against local PostgreSQL and a
local mail sink. It tests the actual confirmation page without sending mail.
These tests do not prove live AWS delivery, hosted database concurrency, or
Supabase's deployed runtime. They do not mock browser requests.

For hosted persistence, the existing opt-in test remains available:

```sh
WAITLIST_LIVE_TEST=1 npm run test:live
```

It requires `WAITLIST_ENDPOINT`, `WAITLIST_DATABASE_URL`, `WAITLIST_TEST_EMAIL`,
and `psql`. Set `WAITLIST_TEST_EMAIL` to an inbox you control or an SES simulator
recipient. This opt-in test sends a real verification email and removes only its
generated signup row afterward; it does not consume the email link.

Before enabling public signup, use an inbox you control to verify live signup,
interest storage, confirmation, expired/used links, and resend feedback. Check
`email_verified_at` in the hosted table and check SES delivery results. The homepage can accept real registrations before SES is configured. Verify
that rows appear in the hosted table even when `verification_sent` is false.
