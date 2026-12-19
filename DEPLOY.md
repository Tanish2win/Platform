# Deploy Studybelike on Vercel

Target: Next.js 16.5.1, Node 22.x, Supabase, Vercel. No credentials are embedded.

## 1. GitHub
Unzip the delivery. The archive root contains package.json, vercel.json, app/, lib/, supabase/, etc. Create a private GitHub repository and upload ALL extracted files to its root (including hidden .npmrc and .env.example). Do not upload the ZIP as a single file to the repository. Never commit .env.local or real keys.

## 2. Supabase
Create a separate staging database first. In SQL Editor, apply the files under supabase/migrations/ from 0001 through 0008 in numerical order. If migrating an existing Phase 4 installation, back up the database and apply only 0008 once. Stop if a migration reports an error. The new unique Razorpay index assumes one Razorpay payment row per local order; resolve any legacy duplicates deliberately before applying 0008.
Do not load seed.sql in production. For development, sample rows are optional.

Under Authentication → URL Configuration, set the site URL and allowed callback URLs:
- https://YOUR-DOMAIN/auth/callback
- http://localhost:3000/auth/callback (development only)
- Your specific preview URLs, if used.

Enable email confirmation; configure custom SMTP for real authentication mail. Use separate preview/staging databases and test keys.

## 3. Import the repository in Vercel
New Project → Import Git Repository. Framework: Next.js. Root directory: repository root (where package.json sits). Node.js: 22.x. Install: npm ci (the checked-in .npmrc resolves legacy peer conflicts). Build: npm run build. Output directory: default. Do not set an export/static preset.
The public catalogue is read during the build, so Supabase credentials, network access and migrations must be ready before building.

### Environment variables
Add in Settings → Environment Variables before deployment. Scope production and preview correctly. Variables not needed yet may be blank.

| Name | Requirement |
|---|---|
| NEXT_PUBLIC_SUPABASE_URL | Required, project API URL |
| NEXT_PUBLIC_SUPABASE_ANON_KEY | Required, publishable/anon key |
| SUPABASE_SERVICE_ROLE_KEY | Required, server-only secret |
| NEXT_PUBLIC_SITE_URL | Required, your HTTPS website origin |
| NEXT_PUBLIC_CONTACT_EMAIL | Recommended, real support email |
| CRON_SECRET | Required for scheduled updates; random 32+ character secret |
| YOUTUBE_API_KEY | Enable YouTube Data API v3 in Google Cloud |
| YOUTUBE_CHANNEL_ID | Your actual UC… channel ID, preferred |
| YOUTUBE_CHANNEL_HANDLE | Alternative @handle if ID is absent |
| UPSTASH_REDIS_REST_URL | Required for checkout and tutor |
| UPSTASH_REDIS_REST_TOKEN | Required, server-only |
| BUNNY_STREAM_LIBRARY_ID | For private course video |
| BUNNY_STREAM_TOKEN_AUTH_KEY | Bunny embed token authentication key |
| NEXT_PUBLIC_PAYMENTS_ENABLED | false until test-mode acceptance |
| RAZORPAY_KEY_ID | Gateway key ID; test mode first |
| RAZORPAY_KEY_SECRET | Server-only |
| RAZORPAY_WEBHOOK_SECRET | Separate webhook signing secret |
| RESEND_API_KEY | Optional receipt email delivery |
| EMAIL_FROM | Verified sender (domain verification needed) |
| OPENAI_API_KEY | Optional tutor API secret |
| OPENAI_MODEL | Defaults to gpt-4.1-mini |

Generate CRON_SECRET locally with a cryptographically random generator (e.g. openssl rand -hex 32). Never use example keys. All server secrets must NOT have the NEXT_PUBLIC_ prefix. Redeploy after changing build-time public variables.

Press Deploy. Connect your domain in Vercel Settings → Domains and update Supabase auth URLs and NEXT_PUBLIC_SITE_URL.

## 4. Initial administrator
Register and verify an account. In Supabase SQL Editor, using the verified account's UUID from Authentication → Users:

    insert into public.user_roles(user_id, role_id)
    select 'YOUR-USER-UUID', id from public.roles where name='admin'
    on conflict do nothing;

Open /admin. Existing course, module, resource, student, order, coupon and site-content tools are retained. Add teachers/parents and link verified student/parent IDs at /admin/integrations. Obtain appropriate consent before sharing student data; revoke access when consent changes. Teacher links are visible to all active signed-in learners, not restricted to private cohorts.

## 5. YouTube channel and library sync
Use Google Cloud → APIs & Services → enable YouTube Data API v3 → create API key with API restriction to YouTube Data API v3. Set YOUTUBE_CHANNEL_ID or YOUTUBE_CHANNEL_HANDLE to your own account.
In /admin/integrations, press Sync now for YouTube and library. The sync reads all pages of uploads, playlists and their membership, as well as public video metadata. Non-embeddable videos link back to YouTube; private/unavailable videos are not imported. Larger channels can run into API quotas/serverless timeouts; split jobs or extend duration on your plan if needed.

vercel.json schedules GET /api/cron/sync daily at 02:00 UTC (07:30 IST). It uses Vercel's Authorization: Bearer CRON_SECRET mechanism. Vercel's legacy Cron Jobs configuration is used for this ZIP; if the dashboard requires Schedules, register these same authenticated endpoints with the equivalent daily cadence. The scheduled invocation is once per day, NOT instant upon new upload; faster intervals require appropriate scheduling plan/configuration. Manually sync in admin for immediate refresh.
Sync reads public YouTube metadata; it does not download or re-upload media. The library starts with curated publisher links, then discovers relevant direct PDF links from official CBSE sample-paper indexes for current/prior academic years. It preserves previous discovered links; verify their continued availability periodically. Generic publisher links cover grades 9–12, not every chapter/file on the internet. NCERT restricts hosting/republication and textbook deep links; the catalogue directs users to the publisher portal rather than hosting books or linking textbook PDFs. Verify permission/terms before adding direct links or republishing any materials.

## 6. Razorpay acceptance (do not accept real money until verified)
Use Razorpay test mode. Configure automatic payment capture in its dashboard. Configure webhook URL:
https://YOUR-DOMAIN/api/webhooks/razorpay
Events: payment.captured, order.paid, refund.processed. Use a separate webhook secret. Set NEXT_PUBLIC_PAYMENTS_ENABLED=true only on staging first and redeploy.

Create a paid course and publish a lesson. Test a valid coupon and invalid/expired coupon, duplicate pending checkout, captured payment, signed webhook replay, unsigned webhook rejection, wrong amount rejection, course access, order receipt and full refund. Test cancelled and interrupted checkout. A pending order is reused at its original price; it reserves a limited coupon. Pending orders with a missing gateway ID must be reconciled manually against the gateway dashboard/receipt before cancellation or release; do not mark them paid by guessing. This conservative behavior prevents creating two gateway orders on an ambiguous network error.
UPI appears according to payment methods enabled by Razorpay (not guaranteed). Refunding the remaining balance is an explicit administrator action. A refund event updates records and revokes enrolment only on full refund. The receipt is not a GST tax invoice. Configure taxes, legally appropriate invoices, refund and privacy policies with professional advice before operating commercially.
Resend receipt job runs daily at 03:00 UTC, processes up to five outstanding receipts per invocation, with provider idempotency key. Increase frequency or implement durable queue for high-volume sales. Authentication emails use Supabase SMTP separately.

## 7. Video, AI and live classroom
For paid course videos, create Bunny Stream library, enable embed-view token authentication, add allowed domains and copy its token key. In admin curriculum, paste the video GUID.
Configure OPENAI_API_KEY and Upstash for AI tutor. Review answers, moderation, usage costs, minor/student privacy and consent requirements before public launch. No chat history is stored by the application; the prompt is sent to the configured AI service.
Teachers use already-created meeting URLs (Meet/Zoom/Teams/YouTube) and optional recording URLs; the platform does not provide its own conferencing, attendance or recording engine. Current exams are local timed starter diagnostics, not proctored, persistent or high-stakes testing. Virtual labs include two working simulations and external experiment links. Existing Phase 4 free-preview playback for non-enrolled users, Mux, certificates, instructor course-edit permissions and manual admin enrolment remain outside the implemented scope.

## 8. Go-live checklist
- Confirm separate staging and production projects and keys.
- Run all unit and SQL tests; test actual Supabase Auth, email, storage, RLS, video playback, admin access, parent consent/role isolation, signed links and password reset.
- Confirm cron execution and API quota; check latest sync timestamps.
- Test checkout in Razorpay test mode including webhook retries and refunds, then obtain business/KYC approval.
- Review child privacy and consent, terms, content permissions, order/refund policies, GST invoices, monitoring, backups, incident response, accessibility and load testing.
- Run a security review and verify dependency advisories before publicly launching.
- Use a commercial-compatible Vercel plan for selling courses.

This package does not deploy itself or provision third-party accounts. Production payment and AI services are disabled until you configure them.
