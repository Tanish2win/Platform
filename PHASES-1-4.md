# Studybelike

Online course marketplace built with Next.js 16 (App Router), Supabase and Vercel, in phases.

**Status: Phases 1 (Foundation), 2 (Public website), 3 (Admin dashboard) and 4 (Student portal) complete.** Payments (Phase 5) and the final hardening pass (Phase 6) remain.

**Deploying:** see [DEPLOY.md](DEPLOY.md) for the step-by-step Vercel + Supabase guide.

## What exists now
- Next.js 16, React 19, strict TypeScript, Tailwind 4, Cache Components enabled
- Supabase clients: browser, server (RLS applies) and admin (`server-only`, service role)
- Auth: register, login, logout, email verification, forgot and reset password
- `proxy.ts` (Next 16's replacement for `middleware.ts`): session refresh and redirects (UX only)
- Server guards: `requireUser()` and `requireAdmin()` (admin is checked in Postgres via `is_admin()`)
- Database: `supabase/migrations/0001` to `0004` (schema, functions and triggers, RLS, storage)
- Access tests: `supabase/tests/rls.test.sql` (38 checks)

## Phase 2: public website
- Homepage, `/courses` (search, category, price, sort, pagination), `/courses/[slug]`, `/resources`
- SEO: dynamic metadata, Open Graph, JSON-LD (Organization, Course, FAQPage), `sitemap.xml`, `robots.txt`
- Public pages use `"use cache"` with tags (`lib/cache-tags.ts`); admin edits will call `revalidateTag` (Phase 3)
- `/api/resources/[id]/download`: checks `can_access_resource` in Postgres, then issues a 60-second signed URL
- Purchase buttons are disabled ("Enrolment opens soon") until Phase 5; set `NEXT_PUBLIC_PAYMENTS_ENABLED=true` only after Razorpay works
- Testimonials and FAQs appear only when real rows exist; `supabase/seed.sql` adds clearly-labelled sample courses and FAQs (run it on a dev project only, and delete before launch)
- Run `supabase/migrations/0005_catalog_support.sql` after 0001-0004
- Unit tests: `npm test`

## Phase 3: admin dashboard (`/admin`)
- **Overview:** headline numbers, 12-month revenue chart (verified paid orders only), recent orders, popular courses, new sign-ups
- **Courses:** create/edit, draft/published/archived, featured flag, instructors, thumbnail upload; publishing requires a published lesson
- **Curriculum builder:** modules and lessons with add, edit, delete and up/down reordering, free-preview flag, video provider/ID
- **Resources:** direct-to-storage uploads (50 MB limit on Supabase free), links, categories, course/lesson association, four visibility levels, per-student grants by email, file replacement, preview
- **Students:** search and filter, profile with enrolments and orders, suspend/reactivate (profile status plus an Auth ban; admins and yourself are protected)
- **Orders:** search by order number, transaction ID or email; filter by status; order detail with payments and refund amounts (viewing only until Phase 5)
- **Coupons:** percent or fixed, caps, start/expiry (IST), usage limits, per-student limits, course restrictions, activate/deactivate; used coupons cannot be deleted
- **Site content:** categories, instructors, FAQs, testimonials, announcements
- Run migration `0006_admin_support.sql` after 0001-0005

### How admin security works
Every admin page and Server Action starts with `adminContext()`, which calls `requireAdmin()` (role checked in Postgres by `is_admin()`) before the service-role client is created. Do not skip it in new admin code. `proxy.ts` redirects are only a convenience.

### Storage setup
Buckets `resources` (private), `course-media` and `avatars` (public) are created by migration `0004`. Uploads go from the browser straight to Supabase using a short-lived signed token issued only to admins.

### Tests
- `npm test` runs unit tests (63) and skips integration tests unless configured.
- Integration tests (`tests/integration`) exercise the admin services against a real database. Point them at a **scratch** Supabase project or local Postgres+PostgREST, never production:
  `TEST_SUPABASE_URL=... TEST_SERVICE_KEY=... TEST_ANON_KEY=... npm test`
  (run `tests/integration/fixtures.sql` first; it creates two test users).
- Database tests: `psql "$DATABASE_URL" -f supabase/tests/rls.test.sql` and `.../admin.test.sql` and `.../student.test.sql` (scratch database, rolled back).

## Phase 4: student portal
- `/dashboard`: welcome, enrolled / in-progress / completed counts, resume card, recent activity, announcements
- `/dashboard/courses`, `/dashboard/resources` (everything the student may download), `/dashboard/orders` with printable receipts, `/dashboard/settings` (profile, picture, email change, password change with current-password check)
- `/learn/[courseSlug]` resumes where the student left off; `/learn/[courseSlug]/[lessonId]` has the player, curriculum sidebar, downloads, previous/next and "mark as completed"
- Progress: position saved every ~15 s, on pause and when the tab is hidden; the lesson completes when the video ends; courses auto-complete (`enrollments.completed_at`)
- Free courses: signed-in students enrol themselves through the `enroll_free()` database function (paid courses can never use it)
- Enrolled students keep access to a course after an admin archives it
- Run migration `0007_student_portal.sql` after 0001-0006

### Video (Bunny Stream)
1. Create a Stream library. In **Library > Security**: enable *Embed view token authentication* and copy the **token authentication key** (this is not the API key). Add your domains under *Allowed domains* (include `localhost` for development and your Vercel preview domain).
2. Set `BUNNY_STREAM_LIBRARY_ID` and `BUNNY_STREAM_TOKEN_AUTH_KEY` in Vercel and `.env.local`.
3. In the admin curriculum builder, choose *Bunny Stream* and paste the video's GUID.
4. The server signs a 4-hour embed URL only after Postgres confirms the student may view the lesson. The key never reaches the browser. If the variables are missing, students see "video isn't available" and admins see the reason; nothing pretends to work.
- Mux is not implemented yet (the video layer is isolated in `lib/video/`).

### Rate limiting (Upstash)
Progress saves, resource downloads, free enrolment, email changes and password changes are rate limited when `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are set. **Without them rate limiting is off** (the app logs a warning in production), so set them before launch.

### Security notes
- Student queries run as the signed-in user (RLS) and are also filtered by `user_id`, so an admin's own dashboard shows only their own data.
- Writing progress requires enrolment (`can_track_progress`); free-preview lessons can be viewed by anyone but never tracked by non-students.
- Receipts say "not a tax invoice". If you charge GST you need proper tax invoices; confirm with an accountant before launch.

## Setup
1. Create a Supabase project. In the SQL Editor, run the seven files in `supabase/migrations/` in order (0001 to 0007), then optionally `supabase/seed.sql` for sample content
   (or use the Supabase CLI: `supabase db push`).
2. Copy `.env.example` to `.env.local` and fill in `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` (Project Settings > API).
3. In Supabase > Authentication > URL Configuration, set the Site URL to your domain and add
   `http://localhost:3000/auth/callback` and `https://YOURDOMAIN/auth/callback` as redirect URLs.
4. Run `npm install && npm run dev`.
5. After registering, make yourself admin in the SQL Editor:
   `insert into user_roles (user_id, role_id) select '<your-user-uuid>', id from roles where name = 'admin';`

## Testing the database rules
Apply all migrations to a scratch database, then run
`psql "$DATABASE_URL" -f supabase/tests/rls.test.sql`.
It rolls back and prints `ok:` for each check, or raises an error on failure.
Do not run it against production.

## Conventions
- Never prefix secrets with `NEXT_PUBLIC_`. Only `lib/supabase/admin.ts` reads the service role key.
- `lessons.video_id` and `resources.storage_path` / `external_url` are column-protected, so clients cannot
  select them. Select explicit columns from the user client (never `select *` on those two tables).
  Server code reads the private columns with the admin client only after `can_access_lesson` or
  `can_access_resource` passes.
- Cache Components: `export const dynamic = "force-dynamic"` is not allowed. Runtime data (cookies,
  searchParams) must sit under a Suspense boundary; `loading.tsx` provides one.

## Known notes
- Not built yet: playback for non-enrolled free-preview lessons, Mux playback, certificates, refund actions (Phase 5), drag-and-drop reordering (arrows are used), homepage banner editor, manual enrolment by admins.
- Admin pages stream their content, so a missing record shows the not-found screen with HTTP 200. Public pages return real 404s.
- `next build` prints a warning about `partialPrefetching`. It is harmless: enabling it currently turns unknown
  course URLs into HTTP 200 instead of 404, which is bad for SEO, so it stays off.
- Pagination, filters and search run on the server against Postgres. Search uses `ilike` on title and short description.
