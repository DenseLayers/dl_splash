# dl_splash
DenseLayers.com (interim site, because the database got nuked)

Run `npm run preview:waitlist` and open [the front-end preview](http://127.0.0.1:8001/index-modern.html). Signup and interest selection run entirely in the browser. No backend configuration is needed; refreshing resets the form.

Live mode uses the existing Supabase backend plus Amazon SES for email verification. See [setup and deployment](docs/reviewer-waitlist.md). The homepage stays in local preview until an endpoint is configured.
