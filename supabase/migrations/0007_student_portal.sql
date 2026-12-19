-- Studybelike Phase 4: student portal.

-- Students keep access to courses they own even after an admin archives them.
create policy courses_read_enrolled on public.courses for select to authenticated
  using ((select public.has_course_access((select auth.uid()), id)));
create policy course_instructors_read_enrolled on public.course_instructors for select to authenticated
  using ((select public.has_course_access((select auth.uid()), course_id)));
create policy modules_read_enrolled on public.modules for select to authenticated
  using ((select public.has_course_access((select auth.uid()), course_id)));
create policy lessons_read_enrolled on public.lessons for select to authenticated
  using (is_published and (select public.has_course_access((select auth.uid()), course_id)));

-- Keep enrollments.completed_at in step with lesson progress.
create or replace function public.refresh_enrollment_completion() returns trigger
language plpgsql security definer set search_path = '' as $$
declare cid uuid := coalesce(new.course_id, old.course_id); uid uuid := coalesce(new.user_id, old.user_id);
        v_total int; v_done int;
begin
  select count(*) into v_total from public.lessons where course_id = cid and is_published;
  select count(*) into v_done from public.lesson_progress lp join public.lessons l on l.id = lp.lesson_id
    where lp.user_id = uid and lp.course_id = cid and lp.completed and l.is_published;
  update public.enrollments
     set completed_at = case when v_total > 0 and v_done >= v_total then coalesce(completed_at, now()) else null end
   where user_id = uid and course_id = cid;
  return null;
end $$;
create trigger lesson_progress_completion after insert or update of completed or delete on public.lesson_progress
  for each row execute function public.refresh_enrollment_completion();

-- One round trip for dashboards: progress per active enrolment of the CURRENT user.
create or replace function public.my_course_progress()
returns table (course_id uuid, total_lessons int, completed_lessons int, last_lesson_id uuid, last_activity timestamptz)
language sql stable security definer set search_path = '' as $$
  select e.course_id,
    (select count(*)::int from public.lessons l where l.course_id = e.course_id and l.is_published),
    (select count(*)::int from public.lesson_progress lp join public.lessons l on l.id = lp.lesson_id
       where lp.user_id = e.user_id and lp.course_id = e.course_id and lp.completed and l.is_published),
    (select lp.lesson_id from public.lesson_progress lp join public.lessons l on l.id = lp.lesson_id
       where lp.user_id = e.user_id and lp.course_id = e.course_id and l.is_published order by lp.updated_at desc limit 1),
    (select max(lp.updated_at) from public.lesson_progress lp where lp.user_id = e.user_id and lp.course_id = e.course_id)
  from public.enrollments e
  where e.user_id = auth.uid() and e.status = 'active';
$$;
revoke all on function public.my_course_progress() from public, anon;
grant execute on function public.my_course_progress() to authenticated;

-- Free courses: a signed-in, active student enrols themselves. Paid courses can never use this path.
create or replace function public.enroll_free(p_course_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not signed in' using errcode = '28000'; end if;
  if not public.is_active_user(v_uid) then raise exception 'account suspended' using errcode = '42501'; end if;
  if not exists (select 1 from public.courses where id = p_course_id and status = 'published' and effective_price_paise = 0) then
    raise exception 'course is not free or not available' using errcode = '42501';
  end if;
  insert into public.enrollments (user_id, course_id) values (v_uid, p_course_id)
  on conflict (user_id, course_id) do update set status = 'active' where public.enrollments.status <> 'active';
end $$;
revoke all on function public.enroll_free(uuid) from public, anon;
grant execute on function public.enroll_free(uuid) to authenticated;

-- Progress may only be recorded by enrolled students (or admins previewing), never by someone who merely
-- passes the "can view" check for a free-preview lesson.
create or replace function public.can_track_progress(uid uuid, lid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.lessons l
    where l.id = lid and l.is_published
      and (public.has_course_access(uid, l.course_id) or public.is_admin(uid))
  );
$$;
drop policy progress_insert_own on public.lesson_progress;
drop policy progress_update_own on public.lesson_progress;
create policy progress_insert_own on public.lesson_progress for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.can_track_progress((select auth.uid()), lesson_id)));
create policy progress_update_own on public.lesson_progress for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and (select public.can_track_progress((select auth.uid()), lesson_id)));
