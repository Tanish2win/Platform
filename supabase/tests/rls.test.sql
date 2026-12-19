-- RLS / access tests. Run against a DB with all migrations applied.
-- Each check raises an exception on failure.
\set ON_ERROR_STOP on
begin;

create or replace function pg_temp.as_user(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(uid::text, ''), true);
  execute case when uid is null then 'set local role anon' else 'set local role authenticated' end;
end $$;
create or replace function pg_temp.as_service() returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', '', true); execute 'reset role'; end $$;
create or replace function pg_temp.expect(cond boolean, msg text) returns void language plpgsql as $$
begin if not cond then raise exception 'FAIL: %', msg; end if; raise notice 'ok: %', msg; end $$;

select pg_temp.as_service();
-- start from an empty catalogue even if seed.sql was loaded (everything rolls back at the end)
delete from public.resources; delete from public.faqs; delete from public.courses;
-- fixtures: admin, alice (student, will buy), bob (student)
insert into auth.users (id, raw_user_meta_data) values
 ('00000000-0000-0000-0000-0000000000a1', '{"full_name":"Admin"}'),
 ('00000000-0000-0000-0000-0000000000b1', '{"full_name":"Alice"}'),
 ('00000000-0000-0000-0000-0000000000b2', '{"full_name":"Bob"}');
insert into public.user_roles select '00000000-0000-0000-0000-0000000000a1', id from public.roles where name='admin';

select pg_temp.expect((select count(*) from public.profiles) = 3, 'signup trigger creates profiles');
select pg_temp.expect((select count(*) from public.user_roles ur join public.roles r on r.id=ur.role_id where r.name='student') = 3, 'signup assigns student role');

insert into public.courses (id, title, slug, status, price_paise) values
 ('10000000-0000-0000-0000-000000000001','Pub Course','pub-course','published',49900),
 ('10000000-0000-0000-0000-000000000002','Draft Course','draft-course','draft',9900);
insert into public.modules (id, course_id, title) values ('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','M1');
insert into public.lessons (id, module_id, title, video_id, is_free_preview) values
 ('30000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','Preview lesson','vid-1', true),
 ('30000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000001','Paid lesson','vid-2', false);
select pg_temp.expect((select course_id from public.lessons where title='Paid lesson') = '10000000-0000-0000-0000-000000000001', 'lesson.course_id synced from module');
insert into public.resources (id, title, kind, storage_path, course_id, visibility, is_published) values
 ('40000000-0000-0000-0000-000000000001','Free notes','pdf','a.pdf',null,'public',true),
 ('40000000-0000-0000-0000-000000000002','Members notes','pdf','b.pdf',null,'registered',true),
 ('40000000-0000-0000-0000-000000000003','Course slides','ppt','c.pptx','10000000-0000-0000-0000-000000000001','purchasers',true),
 ('40000000-0000-0000-0000-000000000004','Unpublished','pdf','d.pdf',null,'public',false);
insert into public.coupons (id, code, discount_type, discount_value) values ('50000000-0000-0000-0000-000000000001','LAUNCH10','percent',10);

-- ---------- anonymous ----------
select pg_temp.as_user(null);
select pg_temp.expect((select count(*) from public.courses) = 1, 'anon sees only published courses');
select pg_temp.expect((select count(*) from public.resources) = 1, 'anon sees only public published resources');
select pg_temp.expect((select count(*) from public.profiles) = 0, 'anon cannot read profiles');
select pg_temp.expect((select count(*) from public.coupons) = 0, 'anon cannot read coupons');
do $$ begin
  begin perform video_id from public.lessons; raise exception 'FAIL: anon read video_id';
  exception when insufficient_privilege then raise notice 'ok: anon cannot select lessons.video_id'; end;
  begin perform storage_path from public.resources; raise exception 'FAIL: anon read storage_path';
  exception when insufficient_privilege then raise notice 'ok: anon cannot select resources.storage_path'; end;
end $$;

-- ---------- Alice, not yet enrolled ----------
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
select pg_temp.expect((select count(*) from public.courses) = 1, 'student cannot see draft course');
select pg_temp.expect((select count(*) from public.resources) = 2, 'unenrolled student sees public + registered, not purchasers-only');
select pg_temp.expect(public.can_access_lesson(auth.uid(), '30000000-0000-0000-0000-000000000001'), 'free preview lesson accessible');
select pg_temp.expect(not public.can_access_lesson(auth.uid(), '30000000-0000-0000-0000-000000000002'), 'paid lesson blocked before purchase');
do $$ begin
  begin update public.profiles set status='suspended' where id = auth.uid(); raise exception 'FAIL: self-suspend allowed';
  exception when raise_exception then
    if sqlerrm like 'FAIL%' then raise; end if; raise notice 'ok: student cannot change own status'; end;
  begin insert into public.enrollments (user_id, course_id) values (auth.uid(), '10000000-0000-0000-0000-000000000001');
    raise exception 'FAIL: self-enrol allowed';
  exception when insufficient_privilege then raise notice 'ok: student cannot self-enrol'; end;
  begin insert into public.lesson_progress (user_id, lesson_id) values (auth.uid(), '30000000-0000-0000-0000-000000000002');
    raise exception 'FAIL: progress on locked lesson allowed';
  exception when insufficient_privilege then raise notice 'ok: no progress rows on locked lessons'; end;
  begin insert into public.user_roles (user_id, role_id) select auth.uid(), id from public.roles where name='admin';
    raise exception 'FAIL: self-promote allowed';
  exception when insufficient_privilege then raise notice 'ok: student cannot grant themselves admin'; end;
end $$;

-- ---------- purchase + duplicate webhook ----------
select pg_temp.as_service();
insert into public.orders (id, user_id, status, subtotal_paise, discount_paise, total_paise, coupon_id)
  values ('60000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000b1','pending',49900,4990,44910,'50000000-0000-0000-0000-000000000001');
insert into public.order_items (order_id, course_id, title, price_paise)
  values ('60000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','Pub Course',49900);
insert into public.payments (order_id, provider_order_id, amount_paise) values ('60000000-0000-0000-0000-000000000001','order_X',44910);
select public.fulfil_order('60000000-0000-0000-0000-000000000001','pay_X','upi');
select public.fulfil_order('60000000-0000-0000-0000-000000000001','pay_X','upi');   -- duplicate delivery
select pg_temp.expect((select count(*) from public.enrollments) = 1, 'duplicate fulfilment creates exactly one enrolment');
select pg_temp.expect((select times_redeemed from public.coupons) = 1, 'duplicate fulfilment redeems coupon once');
select pg_temp.expect((select status from public.orders) = 'paid', 'order marked paid');
select pg_temp.expect((select status from public.payments) = 'captured', 'payment marked captured');
do $$ begin
  begin set local role authenticated; perform public.fulfil_order('60000000-0000-0000-0000-000000000001','x');
    raise exception 'FAIL: student called fulfil_order';
  exception when insufficient_privilege then raise notice 'ok: fulfil_order not callable by students'; end;
end $$;
select pg_temp.as_service();

-- ---------- Alice after purchase ----------
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
select pg_temp.expect(public.can_access_lesson(auth.uid(), '30000000-0000-0000-0000-000000000002'), 'paid lesson unlocked after purchase');
select pg_temp.expect((select count(*) from public.resources) = 3, 'purchaser now sees course resource');
insert into public.lesson_progress (user_id, lesson_id, last_position_seconds, completed) values (auth.uid(),'30000000-0000-0000-0000-000000000002',120,true);
select pg_temp.expect((select completed_at is not null and course_id is not null from public.lesson_progress), 'progress saved with completed_at + course_id');
select pg_temp.expect((select count(*) from public.orders) = 1, 'student sees own order');

-- ---------- Bob: isolation ----------
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b2');
select pg_temp.expect((select count(*) from public.orders) = 0, 'other student cannot see Alice''s orders');
select pg_temp.expect((select count(*) from public.enrollments) = 0, 'other student cannot see Alice''s enrolments');
select pg_temp.expect((select count(*) from public.lesson_progress) = 0, 'other student cannot see Alice''s progress');
select pg_temp.expect(not public.can_access_lesson(auth.uid(), '30000000-0000-0000-0000-000000000002'), 'Bob still blocked from paid lesson');
select pg_temp.expect((select count(*) from public.resources) = 2, 'Bob does not see purchasers-only resource');

-- ---------- suspended account loses access ----------
select pg_temp.as_service();
update public.profiles set status='suspended' where id='00000000-0000-0000-0000-0000000000b1';
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
select pg_temp.expect(not public.can_access_lesson(auth.uid(), '30000000-0000-0000-0000-000000000002'), 'suspended student loses lesson access');
select pg_temp.as_service();
update public.profiles set status='active' where id='00000000-0000-0000-0000-0000000000b1';

-- ---------- admin ----------
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.expect((select count(*) from public.courses) = 2, 'admin sees draft courses');
select pg_temp.expect((select count(*) from public.orders) = 1, 'admin sees all orders');
select pg_temp.expect((select count(*) from public.coupons) = 1, 'admin manages coupons');
select pg_temp.expect((select count(*) from public.profiles) = 3, 'admin sees all profiles');
select pg_temp.expect(public.can_access_lesson(auth.uid(), '30000000-0000-0000-0000-000000000002'), 'admin can access any lesson');
update public.profiles set status='suspended' where id='00000000-0000-0000-0000-0000000000b2';
select pg_temp.expect((select status from public.profiles where id='00000000-0000-0000-0000-0000000000b2') = 'suspended', 'admin can suspend accounts');

rollback;
