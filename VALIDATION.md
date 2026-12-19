# Validation record · 19 December 2026

## Verified locally
- npm dependency installation succeeded; added explicit Vite development dependency and .npmrc to reproduce installation.
- Node.js v22.24.0 (matches Vercel target major).
- TypeScript type generation + no-emit check: passed.
- ESLint: passed (no warnings on final checked application source).
- Vitest: 66 passed; 12 live admin-service integration tests skipped (scratch Supabase credentials unavailable).
- Next.js production build: passed with a local empty, PostgREST-shaped fixture (not a real Supabase deployment).
- Running production server with hostname 127.0.0.1: 13 public route smoke tests HTTP 200; six protected routes redirect HTTP 307; unsigned Razorpay webhook and unauthorized cron HTTP 401.
- PostgreSQL-compatible PGlite with pgcrypto/citext/pg_trgm and minimal simulated Supabase auth/storage schemas: all eight migrations passed. Four SQL suites passed (admin, commerce, RLS, student), including coupon totals, transaction replay, capture, refund, access revocation and role isolation.
- No live project or third-party credentials used.

## Reproduce
Run npm ci, npm run typecheck, npm run lint, npm test with Node 22. For production build use a configured scratch Supabase project. The included tests/fixtures/mock-catalogue.mjs provides an empty local HTTP catalogue only for smoke/build use (not security testing). Set local mock environment variables only in a disposable shell and never on Vercel.
For SQL tests on an actual scratch Supabase database, run each supabase/tests/*.test.sql using psql after applying all migrations.
The PGlite runner scripts/test-sql-pglite.mjs is supplied for reproducibility; install @electric-sql/pglite in a separate temporary directory, copy the runner there, and pass the absolute path to the project's supabase folder. The runner simulates only minimal Supabase auth and storage schemas; it does not replace live database integration tests.

## Not independently verified
Live Vercel deployment, browser visual/accessibility testing, production load tests, real YouTube and publisher sync jobs, paid transactions/webhooks/refunds, mail delivery, Bunny video, actual Supabase Auth/storage, OpenAI API and third-party classroom providers. The initial tests do not demonstrate complete production security or compliance. Do not activate real-money payments until the deployment acceptance checklist passes.
