-- Studybelike Phase 3: admin support (searchable emails, atomic reordering, revenue stats).

-- ---------- profiles.email (mirror of auth.users.email, for admin search) ----------
alter table public.profiles add column email citext;
update public.profiles p set email = u.email from auth.users u where u.id = p.id;
create index profiles_email_idx on public.profiles (email);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), ''), new.email);
  insert into public.user_roles (user_id, role_id)
  select new.id, id from public.roles where name = 'student';
  return new;
end $$;

create or replace function public.sync_profile_email() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end $$;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function public.sync_profile_email();

-- ---------- Atomic reordering (service role only; called after requireAdmin) ----------
-- direction: -1 = move up, +1 = move down. Positions are renumbered 1..n first so gaps never break swaps.
create or replace function public.move_module(p_id uuid, p_direction int) returns void
language plpgsql security definer set search_path = '' as $$
declare v_course uuid; v_ids uuid[]; v_i int;
begin
  select course_id into v_course from public.modules where id = p_id for update;
  if v_course is null then raise exception 'module not found'; end if;
  select array_agg(id order by position, created_at) into v_ids from public.modules where course_id = v_course;
  v_i := array_position(v_ids, p_id);
  if (p_direction < 0 and v_i = 1) or (p_direction > 0 and v_i = array_length(v_ids, 1)) then return; end if;
  v_ids[v_i] := v_ids[v_i + sign(p_direction)::int];
  v_ids[v_i + sign(p_direction)::int] := p_id;
  update public.modules m set position = o.n from unnest(v_ids) with ordinality as o(id, n) where m.id = o.id;
end $$;

create or replace function public.move_lesson(p_id uuid, p_direction int) returns void
language plpgsql security definer set search_path = '' as $$
declare v_module uuid; v_ids uuid[]; v_i int;
begin
  select module_id into v_module from public.lessons where id = p_id for update;
  if v_module is null then raise exception 'lesson not found'; end if;
  select array_agg(id order by position, created_at) into v_ids from public.lessons where module_id = v_module;
  v_i := array_position(v_ids, p_id);
  if (p_direction < 0 and v_i = 1) or (p_direction > 0 and v_i = array_length(v_ids, 1)) then return; end if;
  v_ids[v_i] := v_ids[v_i + sign(p_direction)::int];
  v_ids[v_i + sign(p_direction)::int] := p_id;
  update public.lessons l set position = o.n from unnest(v_ids) with ordinality as o(id, n) where l.id = o.id;
end $$;

-- ---------- Revenue: verified (paid) orders only, last N months ----------
create or replace function public.admin_monthly_revenue(p_months int default 12)
returns table (month date, revenue_paise bigint, orders bigint)
language sql stable security definer set search_path = '' as $$
  select m::date as month,
         coalesce(sum(o.total_paise) filter (where o.status in ('paid', 'partially_refunded')), 0)::bigint,
         count(o.id) filter (where o.status in ('paid', 'partially_refunded'))::bigint
  from generate_series(date_trunc('month', now()) - make_interval(months => greatest(p_months, 1) - 1),
                       date_trunc('month', now()), interval '1 month') as m
  left join public.orders o on date_trunc('month', o.paid_at) = m
  group by m order by m;
$$;

revoke all on function public.move_module(uuid, int), public.move_lesson(uuid, int),
  public.admin_monthly_revenue(int) from public, anon, authenticated;
grant execute on function public.move_module(uuid, int), public.move_lesson(uuid, int),
  public.admin_monthly_revenue(int) to service_role;

-- ---------- Dashboard headline numbers (single round trip) ----------
create or replace function public.admin_stats() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'students',          (select count(*) from public.user_roles ur join public.roles r on r.id = ur.role_id where r.name = 'student'),
    'published_courses', (select count(*) from public.courses where status = 'published'),
    'enrollments',       (select count(*) from public.enrollments where status = 'active'),
    'orders',            (select count(*) from public.orders),
    'paid_orders',       (select count(*) from public.orders where status in ('paid', 'partially_refunded')),
    'revenue_paise',     (select coalesce(sum(total_paise), 0) from public.orders where status in ('paid', 'partially_refunded'))
  );
$$;
revoke all on function public.admin_stats() from public, anon, authenticated;
grant execute on function public.admin_stats() to service_role;
