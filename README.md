# Studybelike · STEM learning platform

Next.js App Router, React, TypeScript, Tailwind, Supabase/PostgreSQL and Vercel. Upgraded from the submitted Phase 4 archive; the original course catalogue, authentication, administration, free resources and student learning portal remain.

## Start here

Read DEPLOY.md for exact Vercel setup. Use Node 22, npm ci, create a Supabase project, apply migrations 0001–0008, copy .env.example to .env.local and supply your account configuration. Run npm run dev for local development.

## New routes

- /classes → four grade pages and twenty subject landing pages.
- /youtube → public uploads, playlists, player, search, class and subject keyword filters, paginated cards. Configure your own channel ID or handle; no unrelated channel is preloaded.
- /library → curated official publisher catalogue and automatic CBSE sample-paper link discovery.
- /examinations → four timed starter diagnostic tests (20 original questions), feedback and explanations.
- /virtual-labs → interactive Ohm's law and projectile-motion experiments, plus official simulation links.
- /ai-tutor → authenticated, rate-limited STEM tutor using configured OpenAI API.
- /teacher → approved teacher scheduling, assignment publishing and item removal.
- /live-classes → signed-in learners access schedules, recordings and assignments. Uses external meeting links.
- /parent → parent-role users can read only administrator-linked student enrolments.
- /admin/integrations → manual content sync, role grants and consent-verified parent links.
- /checkout/[slug] → authenticated Razorpay checkout, coupons, payment verification, signed webhook, transactional fulfilment and refunds.

See VALIDATION.md. This is a tested Vercel-targeted source package, not an already deployed production service. The empty-catalogue fixture verifies compilation and HTTP behavior without private accounts. SQL suites run against embedded PostgreSQL with simulated Supabase auth and storage schemas. Real provider transactions and accounts require end-to-end acceptance tests.

The original documentation is retained in PHASES-1-4.md as historical context; DEPLOY.md and this README supersede obsolete instructions.
