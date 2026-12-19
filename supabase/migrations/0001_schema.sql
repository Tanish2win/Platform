-- Studybelike: core schema. Money is stored as integer paise (INR minor units).
create extension if not exists pgcrypto;
create extension if not exists citext;

-- ---------- Enums ----------
create type course_status     as enum ('draft', 'published', 'archived');
create type course_level      as enum ('beginner', 'intermediate', 'advanced', 'all_levels');
create type account_status    as enum ('active', 'suspended');
create type resource_kind     as enum ('pdf', 'doc', 'ppt', 'excel', 'zip', 'image', 'link', 'video_ref');
create type resource_visibility as enum ('public', 'registered', 'purchasers', 'specific');
create type order_status      as enum ('pending', 'paid', 'failed', 'cancelled', 'refunded', 'partially_refunded');
create type payment_status    as enum ('created', 'authorized', 'captured', 'failed', 'refunded', 'partially_refunded');
create type enrollment_status as enum ('active', 'revoked', 'refunded');
create type discount_type     as enum ('percent', 'fixed');

-- ---------- Generic updated_at trigger ----------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ---------- Identity & roles ----------
create table public.roles (
  id          smallint generated always as identity primary key,
  name        text not null unique,           -- 'student', 'admin', later 'instructor', 'support'
  description text
);
insert into public.roles (name, description) values
  ('student', 'Registered learner'),
  ('admin',   'Full platform administrator');

create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text,
  avatar_path text,                            -- path in the 'avatars' bucket
  phone       text,
  status      account_status not null default 'active',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.user_roles (
  user_id    uuid not null references public.profiles(id) on delete cascade,
  role_id    smallint not null references public.roles(id) on delete restrict,
  granted_at timestamptz not null default now(),
  primary key (user_id, role_id)
);
create index user_roles_role_idx on public.user_roles(role_id);

-- ---------- Catalog ----------
create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null unique,
  description text,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.instructors (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid unique references public.profiles(id) on delete set null,  -- future instructor logins
  name        text not null,
  headline    text,
  bio         text,
  avatar_path text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.courses (
  id                    uuid primary key default gen_random_uuid(),
  title                 text not null,
  slug                  text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  short_description     text,
  description           text,
  thumbnail_path        text,
  category_id           uuid references public.categories(id) on delete set null,
  level                 course_level not null default 'all_levels',
  language              text not null default 'English',
  duration_minutes      int not null default 0 check (duration_minutes >= 0),
  price_paise           int not null default 0 check (price_paise >= 0),
  discount_price_paise  int check (discount_price_paise is null or (discount_price_paise >= 0 and discount_price_paise < price_paise)),
  learning_outcomes     text[] not null default '{}',
  prerequisites         text[] not null default '{}',
  status                course_status not null default 'draft',
  is_featured           boolean not null default false,
  published_at          timestamptz,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);
create index courses_status_idx   on public.courses(status, published_at desc);
create index courses_category_idx on public.courses(category_id);
create index courses_featured_idx on public.courses(is_featured) where is_featured;

create table public.course_instructors (
  course_id     uuid not null references public.courses(id) on delete cascade,
  instructor_id uuid not null references public.instructors(id) on delete cascade,
  sort_order    int not null default 0,
  primary key (course_id, instructor_id)
);
create index course_instructors_instructor_idx on public.course_instructors(instructor_id);

create table public.modules (
  id          uuid primary key default gen_random_uuid(),
  course_id   uuid not null references public.courses(id) on delete cascade,
  title       text not null,
  position    int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index modules_course_idx on public.modules(course_id, position);

create table public.lessons (
  id               uuid primary key default gen_random_uuid(),
  module_id        uuid not null references public.modules(id) on delete cascade,
  course_id        uuid not null references public.courses(id) on delete cascade,  -- denormalised for fast RLS; kept in sync by trigger
  title            text not null,
  description      text,
  position         int not null default 0,
  video_provider   text check (video_provider in ('bunny', 'mux')),
  video_id         text,                       -- provider video GUID; never a public URL
  duration_seconds int not null default 0 check (duration_seconds >= 0),
  is_free_preview  boolean not null default false,
  is_published     boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index lessons_module_idx on public.lessons(module_id, position);
create index lessons_course_idx on public.lessons(course_id);

-- ---------- Resources ----------
create table public.resources (
  id             uuid primary key default gen_random_uuid(),
  title          text not null,
  description    text,
  kind           resource_kind not null,
  storage_path   text,                         -- path in private 'resources' bucket (files)
  external_url   text,                         -- for kind 'link' / 'video_ref'
  file_size      bigint check (file_size is null or file_size >= 0),
  mime_type      text,
  category_id    uuid references public.categories(id) on delete set null,
  course_id      uuid references public.courses(id) on delete cascade,
  lesson_id      uuid references public.lessons(id) on delete cascade,
  visibility     resource_visibility not null default 'purchasers',
  is_published   boolean not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint resources_has_location check (storage_path is not null or external_url is not null),
  constraint resources_purchasers_need_course check (visibility <> 'purchasers' or course_id is not null)
);
create index resources_course_idx   on public.resources(course_id);
create index resources_lesson_idx   on public.resources(lesson_id);
create index resources_category_idx on public.resources(category_id);
create index resources_public_idx   on public.resources(visibility, is_published);

create table public.resource_access_grants (   -- for visibility = 'specific'
  resource_id uuid not null references public.resources(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  granted_at  timestamptz not null default now(),
  primary key (resource_id, user_id)
);
create index resource_grants_user_idx on public.resource_access_grants(user_id);

-- ---------- Bundles ----------
create table public.bundles (
  id                   uuid primary key default gen_random_uuid(),
  title                text not null,
  slug                 text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description          text,
  thumbnail_path       text,
  price_paise          int not null check (price_paise >= 0),
  status               course_status not null default 'draft',
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create table public.bundle_courses (
  bundle_id uuid not null references public.bundles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  primary key (bundle_id, course_id)
);
create index bundle_courses_course_idx on public.bundle_courses(course_id);

-- ---------- Coupons ----------
create table public.coupons (
  id              uuid primary key default gen_random_uuid(),
  code            citext not null unique,
  discount_type   discount_type not null,
  discount_value  int not null check (discount_value > 0),
  max_discount_paise int check (max_discount_paise is null or max_discount_paise > 0),
  starts_at       timestamptz,
  expires_at      timestamptz,
  usage_limit     int check (usage_limit is null or usage_limit > 0),
  per_user_limit  int not null default 1 check (per_user_limit > 0),
  times_redeemed  int not null default 0,
  is_active       boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint coupon_percent_range check (discount_type <> 'percent' or discount_value <= 100)
);
create table public.coupon_courses (            -- empty set = applies to all courses
  coupon_id uuid not null references public.coupons(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  primary key (coupon_id, course_id)
);

-- ---------- Orders & payments ----------
create table public.orders (
  id               uuid primary key default gen_random_uuid(),
  order_number     text not null unique default ('SB-' || upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 10))),
  user_id          uuid not null references public.profiles(id) on delete restrict,
  status           order_status not null default 'pending',
  currency         text not null default 'INR',
  subtotal_paise   int not null check (subtotal_paise >= 0),
  discount_paise   int not null default 0 check (discount_paise >= 0),
  total_paise      int not null check (total_paise >= 0),
  coupon_id        uuid references public.coupons(id) on delete set null,
  paid_at          timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint order_total_consistent check (total_paise = subtotal_paise - discount_paise)
);
create index orders_user_idx   on public.orders(user_id, created_at desc);
create index orders_status_idx on public.orders(status, created_at desc);

create table public.order_items (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references public.orders(id) on delete cascade,
  course_id   uuid references public.courses(id) on delete restrict,
  bundle_id   uuid references public.bundles(id) on delete restrict,
  title       text not null,                  -- snapshot at purchase time
  price_paise int not null check (price_paise >= 0),  -- snapshot at purchase time
  constraint order_item_one_target check ((course_id is not null)::int + (bundle_id is not null)::int = 1)
);
create index order_items_order_idx  on public.order_items(order_id);
create index order_items_course_idx on public.order_items(course_id);

create table public.payments (
  id                  uuid primary key default gen_random_uuid(),
  order_id            uuid not null references public.orders(id) on delete restrict,
  provider            text not null default 'razorpay',
  provider_order_id   text,
  provider_payment_id text,
  status              payment_status not null default 'created',
  amount_paise        int not null check (amount_paise >= 0),
  refunded_paise      int not null default 0 check (refunded_paise >= 0),
  method              text,
  failure_reason      text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (provider, provider_order_id),
  unique (provider, provider_payment_id)
);
create index payments_order_idx on public.payments(order_id);

create table public.payment_events (            -- raw webhook log; unique id = idempotency
  id                uuid primary key default gen_random_uuid(),
  provider          text not null,
  provider_event_id text not null,
  event_type        text not null,
  payload           jsonb not null,
  processed_at      timestamptz,
  error             text,
  created_at        timestamptz not null default now(),
  unique (provider, provider_event_id)
);

-- ---------- Enrollment & progress ----------
create table public.enrollments (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles(id) on delete cascade,
  course_id     uuid not null references public.courses(id) on delete cascade,
  order_item_id uuid references public.order_items(id) on delete set null,
  status        enrollment_status not null default 'active',
  enrolled_at   timestamptz not null default now(),
  completed_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (user_id, course_id)
);
create index enrollments_course_idx on public.enrollments(course_id);

create table public.lesson_progress (
  user_id       uuid not null references public.profiles(id) on delete cascade,
  lesson_id     uuid not null references public.lessons(id) on delete cascade,
  course_id     uuid not null references public.courses(id) on delete cascade,
  completed     boolean not null default false,
  completed_at  timestamptz,
  last_position_seconds int not null default 0 check (last_position_seconds >= 0),
  updated_at    timestamptz not null default now(),
  primary key (user_id, lesson_id)
);
create index lesson_progress_course_idx on public.lesson_progress(user_id, course_id);

create table public.coupon_redemptions (
  id          uuid primary key default gen_random_uuid(),
  coupon_id   uuid not null references public.coupons(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  order_id    uuid not null unique references public.orders(id) on delete cascade,
  redeemed_at timestamptz not null default now()
);
create index coupon_redemptions_user_idx on public.coupon_redemptions(coupon_id, user_id);

-- ---------- Site content ----------
create table public.announcements (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  body        text not null,
  course_id   uuid references public.courses(id) on delete cascade,  -- null = site-wide
  is_published boolean not null default false,
  published_at timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create table public.testimonials (
  id          uuid primary key default gen_random_uuid(),
  author_name text not null,
  author_title text,
  quote       text not null,
  is_published boolean not null default false,   -- publish only real, consented testimonials
  sort_order  int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create table public.faqs (
  id          uuid primary key default gen_random_uuid(),
  course_id   uuid references public.courses(id) on delete cascade,  -- null = site-wide
  question    text not null,
  answer      text not null,
  sort_order  int not null default 0,
  is_published boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create table public.site_banners (
  id          uuid primary key default gen_random_uuid(),
  headline    text not null,
  subheadline text,
  cta_label   text,
  cta_href    text,
  image_path  text,
  is_active   boolean not null default false,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create table public.newsletter_subscribers (
  id          uuid primary key default gen_random_uuid(),
  email       citext not null unique,
  confirmed_at timestamptz,
  created_at  timestamptz not null default now()
);
create table public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  title      text not null,
  body       text,
  read_at    timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications(user_id, created_at desc);

create table public.certificates (               -- future-ready
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  course_id   uuid not null references public.courses(id) on delete cascade,
  certificate_number text not null unique,
  issued_at   timestamptz not null default now(),
  unique (user_id, course_id)
);

-- ---------- updated_at triggers ----------
do $$
declare t text;
begin
  foreach t in array array['profiles','categories','instructors','courses','modules','lessons',
    'resources','bundles','coupons','orders','payments','enrollments','lesson_progress',
    'announcements','testimonials','faqs','site_banners']
  loop
    execute format('create trigger %I_set_updated_at before update on public.%I
                    for each row execute function public.set_updated_at()', t, t);
  end loop;
end $$;
