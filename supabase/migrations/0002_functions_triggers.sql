-- Studybelike: helper functions & triggers. All SECURITY DEFINER functions pin search_path.

-- Create profile + default 'student' role when someone signs up.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), ''));
  insert into public.user_roles (user_id, role_id)
  select new.id, id from public.roles where name = 'student';
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Authorization helpers (single source of truth) ----------
create or replace function public.has_role(role_name text, uid uuid default auth.uid())
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    join public.profiles p on p.id = ur.user_id
    where ur.user_id = uid and r.name = role_name and p.status = 'active'
  );
$$;

create or replace function public.is_admin(uid uuid default auth.uid())
returns boolean language sql stable security definer set search_path = '' as $$
  select public.has_role('admin', uid);
$$;

create or replace function public.is_active_user(uid uuid default auth.uid())
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = uid and status = 'active');
$$;

-- Does this user hold an active enrollment (and an active account) for the course?
create or replace function public.has_course_access(uid uuid, cid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.enrollments e
    join public.profiles p on p.id = e.user_id
    where e.user_id = uid and e.course_id = cid
      and e.status = 'active' and p.status = 'active'
  );
$$;

-- Lesson access: admin, enrolled, or a free preview of a published course.
create or replace function public.can_access_lesson(uid uuid, lid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.lessons l
    join public.courses c on c.id = l.course_id
    where l.id = lid
      and (
        public.is_admin(uid)
        or (c.status = 'published' and l.is_published and l.is_free_preview)
        or (l.is_published and public.has_course_access(uid, l.course_id))
      )
  );
$$;

-- Resource access: mirrors the visibility rules in the product spec.
create or replace function public.can_access_resource(uid uuid, rid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.resources r
    where r.id = rid
      and (
        public.is_admin(uid)
        or (
          r.is_published and (
            r.visibility = 'public'
            or (r.visibility = 'registered' and uid is not null and public.is_active_user(uid))
            or (r.visibility = 'purchasers' and uid is not null
                and r.course_id is not null and public.has_course_access(uid, r.course_id))
            or (r.visibility = 'specific' and uid is not null and public.is_active_user(uid)
                and exists (select 1 from public.resource_access_grants g
                            where g.resource_id = r.id and g.user_id = uid))
          )
        )
      )
  );
$$;

-- ---------- Integrity triggers ----------
-- lessons.course_id always follows the parent module.
create or replace function public.sync_lesson_course() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select m.course_id into new.course_id from public.modules m where m.id = new.module_id;
  if new.course_id is null then raise exception 'module % not found', new.module_id; end if;
  return new;
end $$;
create trigger lessons_sync_course before insert or update of module_id on public.lessons
  for each row execute function public.sync_lesson_course();

-- lesson_progress.course_id always follows the lesson; completed_at is maintained.
create or replace function public.sync_progress() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select l.course_id into new.course_id from public.lessons l where l.id = new.lesson_id;
  if new.course_id is null then raise exception 'lesson % not found', new.lesson_id; end if;
  if new.completed and new.completed_at is null then new.completed_at = now(); end if;
  if not new.completed then new.completed_at = null; end if;
  return new;
end $$;
create trigger lesson_progress_sync before insert or update on public.lesson_progress
  for each row execute function public.sync_progress();

-- Stamp published_at the first time a course/bundle is published.
create or replace function public.stamp_published_at() returns trigger
language plpgsql as $$
begin
  if new.status = 'published' and (tg_op = 'INSERT' or old.status is distinct from 'published')
     and new.published_at is null then
    new.published_at = now();
  end if;
  return new;
end $$;
create trigger courses_stamp_published before insert or update of status on public.courses
  for each row execute function public.stamp_published_at();

-- Students may edit their own profile, but never their own status.
create or replace function public.guard_profile_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status
     and auth.uid() is not null           -- service-role calls have no auth.uid()
     and not public.is_admin(auth.uid()) then
    raise exception 'not allowed to change account status';
  end if;
  return new;
end $$;
create trigger profiles_guard_update before update on public.profiles
  for each row execute function public.guard_profile_update();

-- Idempotent, atomic fulfilment used by the payment webhook (service role only).
-- Marks payment + order paid, creates enrollments (bundles expand), records coupon use.
create or replace function public.fulfil_order(p_order_id uuid, p_provider_payment_id text, p_method text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_order public.orders%rowtype;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'order not found'; end if;
  if v_order.status = 'paid' then return; end if;   -- duplicate delivery: no-op

  update public.payments
     set status = 'captured', provider_payment_id = coalesce(provider_payment_id, p_provider_payment_id),
         method = coalesce(p_method, method)
   where order_id = p_order_id and status in ('created', 'authorized');

  update public.orders set status = 'paid', paid_at = now() where id = p_order_id;

  insert into public.enrollments (user_id, course_id, order_item_id)
  select v_order.user_id, oi.course_id, oi.id
    from public.order_items oi where oi.order_id = p_order_id and oi.course_id is not null
  on conflict (user_id, course_id) do update set status = 'active', order_item_id = excluded.order_item_id;

  insert into public.enrollments (user_id, course_id, order_item_id)
  select v_order.user_id, bc.course_id, oi.id
    from public.order_items oi join public.bundle_courses bc on bc.bundle_id = oi.bundle_id
   where oi.order_id = p_order_id and oi.bundle_id is not null
  on conflict (user_id, course_id) do update set status = 'active', order_item_id = excluded.order_item_id;

  if v_order.coupon_id is not null then
    insert into public.coupon_redemptions (coupon_id, user_id, order_id)
    values (v_order.coupon_id, v_order.user_id, p_order_id)
    on conflict (order_id) do nothing;
    if found then
      update public.coupons set times_redeemed = times_redeemed + 1 where id = v_order.coupon_id;
    end if;
  end if;
end $$;
revoke all on function public.fulfil_order(uuid, text, text) from public, anon, authenticated;
grant execute on function public.fulfil_order(uuid, text, text) to service_role;
