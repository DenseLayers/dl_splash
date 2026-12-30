# dl_splash
DenseLayers.com (interim site, because the database got nuked)

Run `npm run preview:waitlist` and open [the front page](http://127.0.0.1:8001/index-modern.html). It connects to Supabase and saves real registrations and interests. Email delivery is optional; a saved database row counts as signup success.

Live mode uses the existing Supabase backend plus Amazon SES for email verification. See [setup and deployment](docs/reviewer-waitlist.md). For a frontend-only preview, remove the widget’s `endpoint` attribute; that mode resets on refresh.
