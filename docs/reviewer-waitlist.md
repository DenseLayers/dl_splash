# Reviewer waitlist

A standalone native Web Component with a Supabase Edge Function. The existing
homepages and styles are unchanged. You choose where to embed it.

## Embed

Serve the module over HTTPS (or localhost for development):

```html
<script type="module" src="components/reviewer-waitlist.js"></script>
<reviewer-waitlist
  endpoint="https://jurnovjbirwnjohvpewv.supabase.co/functions/v1/reviewer-waitlist">
</reviewer-waitlist>
```

The example assumes the page is at the project root; adjust the relative script
path for pages in subdirectories. The component contains its taxonomy,
markup, styles, and behavior in one module. It inherits the surrounding font and
text color; its neutral controls are scoped inside Shadow DOM. Size and position
the host element with your page's CSS. Multiple instances have independent state.

The endpoint must be deployed and permit the embedding page's origin. A missing
or invalid endpoint disables signup and displays an unavailable message. No API
keys belong in the markup.

### Preview a page locally

Opening HTML directly with `file://` blocks ES module loading, even when the
script path is correct. From the project directory, run:

```sh
python3 -m http.server 8002 --bind 127.0.0.1
```

Open `http://127.0.0.1:8002/index-modern.html`. The form renders without a backend;
signup stays disabled until an endpoint is configured. Use the isolated preview
under Verification below to try signup and optional interests with local storage.

## Visitor flow

1. Name, email, and Human / AI agent / Both are required. The choice describes
   how the person plans to review; this is not an autonomous-agent API.
2. Explicit submission saves the signup. Confirmation appears only after a
   successful backend acknowledgement. Ambiguous failures retain the original
   details for an idempotent retry; validation failures allow correction.
3. Optional interests appear after signup. Broad categories and specific fields
   are independent choices; selecting one does not select the other. Search
   includes category names, field names, and descriptions.
4. Checkboxes save immediately; other-interest text saves after 600ms or blur.
   Saving/Saved/Retry feedback refers only to interests. An interest-save failure
   never cancels signup. Requests are serialized and revisioned to avoid stale
   writes.

Navigation sends the latest interests with a best-effort keepalive request, even
when an earlier request is running. Delivery after closing a tab is not guaranteed;
visitors should wait for **Saved**. A signup remains stored even if optional
interests never arrive.

Credentials and UI state live only in that component instance's memory. Reloading
or visiting another page starts a new form; it does not retrieve previous personal
details. Different signup sessions using the same email produce separate rows,
which can be deduplicated when preparing invitations. No confirmation email is sent,
and addresses are not verified. There is no no-JavaScript signup fallback.

## Deploy the backend

Prerequisites: Supabase CLI, permission to modify project
`jurnovjbirwnjohvpewv`, and its database SQL editor (or an owner connection).
No hosted changes have been made by adding these files.

1. Review and run the migration in `supabase/migrations/20261229150000_reviewer_waitlist.sql`
   in the project's SQL editor. It creates only the waitlist table and its two
   service-role-only functions. Apply it once; it is not a repeatable seed script.
2. Authenticate locally and configure the exact allowed page origins:

   ```sh
   supabase login
   supabase secrets set \
     REVIEWER_WAITLIST_ALLOWED_ORIGINS=https://denselayers.org \
     REVIEWER_WAITLIST_ALLOW_LOCALHOST=false \
     --project-ref jurnovjbirwnjohvpewv
   ```

   For additional sites, use a quoted, comma-separated list of exact origins
   (scheme + host + optional port, without paths or trailing slashes).
   Enable localhost only for development/testing, then disable it for production.
3. Deploy the public function:

   ```sh
   supabase functions deploy reviewer-waitlist \
     --project-ref jurnovjbirwnjohvpewv --no-verify-jwt
   ```

   The project supplies `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` inside the
   Edge Function environment. Never put privileged keys in the component or Git.
   Missing private configuration returns 503; it does not accept a fake signup.
4. Run the checks below before embedding publicly. Backend-only deployment does
   not change either homepage.

The function is public for signup. Update operations require the signup's private
credential, stored only as a SHA-256 hash in the database. RLS and revoked table
privileges block direct access by browser roles. CORS restricts browser origins;
it is not authentication or a defense against nonbrowser clients. The backend
includes a honeypot and request-size/time limits, but no CAPTCHA or rate limiter.

## Data and exports

`public.reviewer_waitlist` stores identity, review method, category/field ID arrays,
other interests, revisions, and timestamps. The component and backend preserve
all 8 supplied categories and 77 field IDs. Tests check taxonomy parity against
`research_field_selector.js`; update both new copies together if taxonomy changes.

The table intentionally denies direct API access, even to `service_role`; the
Edge Function writes through restricted SQL functions. Use the Supabase SQL
editor as an owner to inspect/export signup data:

```sql
select signup_id, name, email, review_method, category_ids, field_ids,
       other_interests, created_at, updated_at
from public.reviewer_waitlist
order by created_at desc;
```

Export these results as CSV for a spreadsheet. Omit `update_token_hash` from exports.

## Component events

Events bubble across Shadow DOM. Listen on the component to keep handling scoped:

```js
const waitlist = document.querySelector('reviewer-waitlist');
waitlist.addEventListener('reviewer-waitlist:signup', event => {
  console.log('Signup saved:', event.detail.signupId);
});
```

| Event | Detail |
| --- | --- |
| `reviewer-waitlist:signup` | `signupId` |
| `reviewer-waitlist:interests-saved` | `signupId`, `revision`, `category_ids`, `field_ids`, `other_interests` |
| `reviewer-waitlist:error` | `operation` (`create` or `save`), safe `message` |

Events never expose update credentials. Interest details may contain personal
information; send them to analytics only if you deliberately choose to do so.

## Verification

Install development dependencies and a Playwright browser:

```sh
npm ci
npx playwright install chromium
npm test
npm run test:browser
```

To use installed Chrome instead: `WAITLIST_BROWSER_CHANNEL=chrome npm run test:browser`.
Node 22+ is recommended for the development tests; no Node runtime is needed on
GitHub Pages. Browser screenshots are written under ignored `test-results/`.

`npm run preview:waitlist` serves an isolated preview on localhost:8001 and prints
the URL. It uses the real HTTP handler with temporary file-backed test storage,
not Supabase. The files are removed when stopped with Ctrl-C. Backend unit tests
use explicitly labeled repository doubles. These checks do not prove PostgreSQL
permissions or hosted persistence.

For database permissions and SQL behavior, run `tests/backend.database.sql` as a
database owner after applying the migration. It wraps its assertions in a rolled
back transaction and tests RLS/grants, idempotency, revisions, and isolation.

For actual function-to-database integration, set these locally in your shell or
secret manager (do not commit their values), then run:

```sh
WAITLIST_LIVE_TEST=1 npm run test:live
```

Required environment variables: `WAITLIST_ENDPOINT` (deployed function URL) and
`WAITLIST_DATABASE_URL` (owner database connection). `psql` must be on PATH. Use a
test project first. The test creates a generated `example.invalid` registration,
checks persistence and concurrent/stale saves, rejects a wrong credential, and
deletes only its generated registration afterward. Without opt-in, the test skips.

Finally, embed on an allowed staging page and perform this manual check:

1. Join with a test name, an email you control, and Both. Expect one confirmed
   signup row and focus on “You’re on the waitlist.”
2. Select Climate science, search for oncology, select the field, and enter an
   Other interest. Wait for Saved. Confirm all three values on that same row in
   the SQL editor; another signup's row must remain unchanged.
3. Test narrow mobile width, keyboard-only navigation, and reduced motion.
4. Reload and verify the data remains in Supabase (the form itself starts fresh).
5. Report the browser, any console error, failed request status, and the exported
   test row without credentials if any check fails.

### Current proof limits

Local tests and screenshot inspection cover the component and handler. Supabase
CLI authentication, deployed Deno execution, SQL permission/concurrency checks,
and actual project persistence require a configured deployment and have not yet
been verified. Safari/Firefox and a physical slower device also remain unverified.
