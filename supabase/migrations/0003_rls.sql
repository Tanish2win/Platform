-- Studybelike: Row Level Security. Default deny; every policy is explicit.
-- Writes by students to money/enrolment tables are NOT allowed here: the server
-- performs them with the service role after validation.

do $$
declare t text;
begin
  foreach t in array array['roles','profiles','user_roles','categories','instructors','courses',
    'course_instructors','modules','lessons','resources','resource_access_grants','bundles',
    'bundle_courses','coupons','coupon_courses','orders','order_items','payments','payment_events',
    'enrollments','lesson_progress','coupon_redemptions','announcements','testimonials','faqs',
    'site_banners','newsletter_subscribers','notifications','certificates']
  loop
    execute format('alter table public.%I enable row level security', t);
    -- Admin full access on every table (role checked in the database, not the UI).
    execute format('create policy %I on public.%I for all to authenticated
                    using ((select public.is_admin())) with check ((select public.is_admin()))',
                   t || '_admin_all', t);
  end loop;
end $$;

-- roles / user_roles / profiles
create policy roles_read on public.roles for select to authenticated using (true);
create policy profiles_read_own on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid()) and (select public.is_active_user()))
  with check (id = (select auth.uid()));
create policy user_roles_read_own on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()));

-- Public catalog
create policy categories_read   on public.categories  for select to anon, authenticated using (true);
create policy instructors_read  on public.instructors for select to anon, authenticated using (true);
create policy courses_read      on public.courses for select to anon, authenticated
  using (status = 'published');
create policy course_instr_read on public.course_instructors for select to anon, authenticated
  using (exists (select 1 from public.courses c where c.id = course_id and c.status = 'published'));
create policy modules_read      on public.modules for select to anon, authenticated
  using (exists (select 1 from public.courses c where c.id = course_id and c.status = 'published'));
create policy lessons_read      on public.lessons for select to anon, authenticated
  using (is_published and exists (select 1 from public.courses c where c.id = course_id and c.status = 'published'));
create policy bundles_read      on public.bundles for select to anon, authenticated using (status = 'published');
create policy bundle_courses_read on public.bundle_courses for select to anon, authenticated
  using (exists (select 1 from public.bundles b where b.id = bundle_id and b.status = 'published'));

-- Resources: metadata visible only to those who may access them.
create policy resources_read on public.resources for select to anon, authenticated
  using ((select public.can_access_resource((select auth.uid()), id)));
create policy resource_grants_read_own on public.resource_access_grants for select to authenticated
  using (user_id = (select auth.uid()));

-- Commerce: students can only READ their own records.
create policy orders_read_own on public.orders for select to authenticated
  using (user_id = (select auth.uid()));
create policy order_items_read_own on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid())));
create policy payments_read_own on public.payments for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid())));
create policy enrollments_read_own on public.enrollments for select to authenticated
  using (user_id = (select auth.uid()));
create policy coupon_redemptions_read_own on public.coupon_redemptions for select to authenticated
  using (user_id = (select auth.uid()));
-- coupons, coupon_courses, payment_events, newsletter_subscribers: admin only (default deny).

-- Progress: students write only their own, only for lessons they can access.
create policy progress_read_own on public.lesson_progress for select to authenticated
  using (user_id = (select auth.uid()));
create policy progress_insert_own on public.lesson_progress for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.can_access_lesson((select auth.uid()), lesson_id)));
create policy progress_update_own on public.lesson_progress for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and (select public.can_access_lesson((select auth.uid()), lesson_id)));

-- Site content
create policy announcements_read on public.announcements for select to authenticated
  using (is_published and (course_id is null or (select public.has_course_access((select auth.uid()), course_id))));
create policy testimonials_read on public.testimonials for select to anon, authenticated using (is_published);
create policy faqs_read on public.faqs for select to anon, authenticated using (is_published);
create policy banners_read on public.site_banners for select to anon, authenticated using (is_active);
create policy notifications_read_own on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy notifications_update_own on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy certificates_read_own on public.certificates for select to authenticated
  using (user_id = (select auth.uid()));

-- ---------- Column-level protection: private pointers never reach the client ----------
-- Video IDs and storage paths are only read by server code (service role) after an access check.
revoke select on public.lessons from anon, authenticated;
grant select (id, module_id, course_id, title, description, position, duration_seconds,
              is_free_preview, is_published, created_at, updated_at)
  on public.lessons to anon, authenticated;

revoke select on public.resources from anon, authenticated;
grant select (id, title, description, kind, file_size, mime_type, category_id, course_id,
              lesson_id, visibility, is_published, created_at, updated_at)
  on public.resources to anon, authenticated;
