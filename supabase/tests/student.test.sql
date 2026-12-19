-- Phase 4 database tests (run after all migrations, on a scratch database).
\set ON_ERROR_STOP on
begin;
create or replace function pg_temp.as_user(uid uuid) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', coalesce(uid::text, ''), true);
  execute case when uid is null then 'set local role anon' else 'set local role authenticated' end; end $$;
create or replace function pg_temp.as_service() returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', '', true); execute 'reset role'; end $$;
create or replace function pg_temp.expect(cond boolean, msg text) returns void language plpgsql as $$
begin if not cond then raise exception 'FAIL: %', msg; end if; raise notice 'ok: %', msg; end $$;

select pg_temp.as_service();
delete from public.resources; delete from public.faqs; delete from public.courses;
insert into auth.users (id,email) values ('00000000-0000-0000-0000-0000000000d1','dee@t.dev'),('00000000-0000-0000-0000-0000000000d2','eve@t.dev');
insert into public.courses (id,title,slug,status,price_paise) values
 ('10000000-0000-0000-0000-0000000000d1','Paid','paid','published',50000),
 ('10000000-0000-0000-0000-0000000000d2','Free','free','published',0),
 ('10000000-0000-0000-0000-0000000000d3','Free draft','free-draft','draft',0);
insert into public.modules (id,course_id,title) values ('20000000-0000-0000-0000-0000000000d1','10000000-0000-0000-0000-0000000000d1','M');
insert into public.lessons (id,module_id,title,position,is_published) values
 ('30000000-0000-0000-0000-0000000000d1','20000000-0000-0000-0000-0000000000d1','L1',1,true),
 ('30000000-0000-0000-0000-0000000000d2','20000000-0000-0000-0000-0000000000d1','L2',2,true),
 ('30000000-0000-0000-0000-0000000000d3','20000000-0000-0000-0000-0000000000d1','Hidden',3,false);
insert into public.enrollments (user_id,course_id) values ('00000000-0000-0000-0000-0000000000d1','10000000-0000-0000-0000-0000000000d1');

-- archived course stays readable for the enrolled student only
update public.courses set status='archived' where id='10000000-0000-0000-0000-0000000000d1';
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d1');
select pg_temp.expect((select count(*) from public.courses where id='10000000-0000-0000-0000-0000000000d1') = 1, 'enrolled student still sees archived course');
select pg_temp.expect((select count(*) from public.lessons where course_id='10000000-0000-0000-0000-0000000000d1') = 2, 'enrolled student sees published lessons only (draft lesson hidden)');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d2');
select pg_temp.expect((select count(*) from public.courses where id='10000000-0000-0000-0000-0000000000d1') = 0, 'other student cannot see the archived course');
select pg_temp.expect((select count(*) from public.lessons where course_id='10000000-0000-0000-0000-0000000000d1') = 0, 'other student cannot see its lessons');

-- a free-preview lesson can be VIEWED by anyone but progress is only for enrolled students
select pg_temp.as_service();
update public.courses set status = 'published' where id = '10000000-0000-0000-0000-0000000000d1';
update public.lessons set is_free_preview = true where id = '30000000-0000-0000-0000-0000000000d1';
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d2');
select pg_temp.expect(public.can_access_lesson(auth.uid(), '30000000-0000-0000-0000-0000000000d1'), 'non-enrolled student can still view a free-preview lesson');
do $$ begin
  begin insert into public.lesson_progress (user_id,lesson_id,last_position_seconds) values (auth.uid(),'30000000-0000-0000-0000-0000000000d1',5);
    raise exception 'FAIL: non-enrolled student recorded progress';
  exception when insufficient_privilege then raise notice 'ok: non-enrolled student cannot record progress on a preview lesson'; end;
end $$;
select pg_temp.as_service();
update public.lessons set is_free_preview = false where id = '30000000-0000-0000-0000-0000000000d1';

-- progress + completion
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d1');
insert into public.lesson_progress (user_id,lesson_id,last_position_seconds) values (auth.uid(),'30000000-0000-0000-0000-0000000000d1',42);
select pg_temp.expect((select total_lessons = 2 and completed_lessons = 0 and last_lesson_id = '30000000-0000-0000-0000-0000000000d1' from public.my_course_progress()), 'my_course_progress: totals ignore unpublished lessons; last lesson tracked');
update public.lesson_progress set completed = true where lesson_id='30000000-0000-0000-0000-0000000000d1';
select pg_temp.expect((select completed_lessons = 1 from public.my_course_progress()), 'one lesson completed counted');
select pg_temp.expect((select completed_at is null from public.enrollments where course_id='10000000-0000-0000-0000-0000000000d1'), 'not complete yet');
insert into public.lesson_progress (user_id,lesson_id,completed) values (auth.uid(),'30000000-0000-0000-0000-0000000000d2',true);
select pg_temp.expect((select completed_at is not null from public.enrollments where course_id='10000000-0000-0000-0000-0000000000d1'), 'course auto-completes when all published lessons are done');
update public.lesson_progress set completed = false where lesson_id='30000000-0000-0000-0000-0000000000d2';
select pg_temp.expect((select completed_at is null from public.enrollments where course_id='10000000-0000-0000-0000-0000000000d1'), 'completion clears when a lesson is un-completed');
select pg_temp.expect((select count(*) from public.my_course_progress()) = 1, 'my_course_progress only returns own enrolments');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d2');
select pg_temp.expect((select count(*) from public.my_course_progress()) = 0, 'other student sees no progress rows');

-- free enrolment
select public.enroll_free('10000000-0000-0000-0000-0000000000d2');
select public.enroll_free('10000000-0000-0000-0000-0000000000d2');
select pg_temp.expect((select count(*) from public.enrollments where course_id='10000000-0000-0000-0000-0000000000d2') = 1, 'free enrolment works and is idempotent');
do $$ begin
  begin perform public.enroll_free('10000000-0000-0000-0000-0000000000d1'); raise exception 'FAIL: enrolled in paid course for free';
  exception when insufficient_privilege then raise notice 'ok: paid (archived) course cannot be claimed free'; end;
  begin perform public.enroll_free('10000000-0000-0000-0000-0000000000d3'); raise exception 'FAIL: enrolled in draft course';
  exception when insufficient_privilege then raise notice 'ok: draft course cannot be enrolled'; end;
end $$;
select pg_temp.expect((select count(*) from public.enrollments) = 1, 'student only sees their own enrolments');
select pg_temp.as_service();
update public.profiles set status='suspended' where id='00000000-0000-0000-0000-0000000000d2';
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d2');
do $$ begin
  begin perform public.enroll_free('10000000-0000-0000-0000-0000000000d2'); raise exception 'FAIL: suspended user enrolled';
  exception when insufficient_privilege then raise notice 'ok: suspended account cannot enrol'; end;
end $$;
select pg_temp.as_user(null);
do $$ begin
  begin perform public.enroll_free('10000000-0000-0000-0000-0000000000d2'); raise exception 'FAIL: anon enrolled';
  exception when insufficient_privilege then raise notice 'ok: anonymous cannot call enroll_free'; end;
  begin perform * from public.my_course_progress(); raise exception 'FAIL: anon read progress';
  exception when insufficient_privilege then raise notice 'ok: anonymous cannot call my_course_progress'; end;
end $$;
rollback;
