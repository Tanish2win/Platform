-- Phase 3 database tests (run after all migrations).
\set ON_ERROR_STOP on
begin;
create or replace function pg_temp.expect(cond boolean, msg text) returns void language plpgsql as $$
begin if not cond then raise exception 'FAIL: %', msg; end if; raise notice 'ok: %', msg; end $$;
reset role;
delete from public.resources; delete from public.faqs; delete from public.courses;

-- profile email mirrors auth.users
insert into auth.users (id, email, raw_user_meta_data) values ('00000000-0000-0000-0000-00000000c001','Dana@Example.com','{"full_name":"Dana"}');
select pg_temp.expect((select email from public.profiles where id='00000000-0000-0000-0000-00000000c001') = 'dana@example.com'::citext, 'signup copies email (case-insensitive)');
update auth.users set email='dana2@example.com' where id='00000000-0000-0000-0000-00000000c001';
select pg_temp.expect((select email from public.profiles where id='00000000-0000-0000-0000-00000000c001') = 'dana2@example.com'::citext, 'email change syncs to profile');

-- reordering
insert into public.courses (id,title,slug) values ('10000000-0000-0000-0000-0000000000c1','T','t-course');
insert into public.modules (id,course_id,title,position) values
 ('20000000-0000-0000-0000-0000000000a1','10000000-0000-0000-0000-0000000000c1','A',1),
 ('20000000-0000-0000-0000-0000000000a2','10000000-0000-0000-0000-0000000000c1','B',5),   -- gap on purpose
 ('20000000-0000-0000-0000-0000000000a3','10000000-0000-0000-0000-0000000000c1','C',9);
select public.move_module('20000000-0000-0000-0000-0000000000a3', -1);
select pg_temp.expect((select string_agg(title, '' order by position) from public.modules where course_id='10000000-0000-0000-0000-0000000000c1') = 'ACB', 'move module up');
select public.move_module('20000000-0000-0000-0000-0000000000a1', -1);   -- already first: no-op
select public.move_module('20000000-0000-0000-0000-0000000000a1', 1);
select pg_temp.expect((select string_agg(title, '' order by position) from public.modules where course_id='10000000-0000-0000-0000-0000000000c1') = 'CAB', 'move module down; first-up is a no-op');
select pg_temp.expect((select array_agg(position order by position) from public.modules where course_id='10000000-0000-0000-0000-0000000000c1') = array[1,2,3], 'positions renumbered without gaps');

insert into public.lessons (id,module_id,title,position) values
 ('30000000-0000-0000-0000-0000000000a1','20000000-0000-0000-0000-0000000000a1','L1',1),
 ('30000000-0000-0000-0000-0000000000a2','20000000-0000-0000-0000-0000000000a1','L2',2);
select public.move_lesson('30000000-0000-0000-0000-0000000000a2', -1);
select pg_temp.expect((select string_agg(title, '' order by position) from public.lessons where module_id='20000000-0000-0000-0000-0000000000a1') = 'L2L1', 'move lesson up');

-- only service_role may call these
do $$ begin
  set local role authenticated;
  begin perform public.move_module('20000000-0000-0000-0000-0000000000a1', 1); raise exception 'FAIL: student reordered modules';
  exception when insufficient_privilege then raise notice 'ok: students cannot call move_module'; end;
  begin perform * from public.admin_monthly_revenue(3); raise exception 'FAIL: student read revenue';
  exception when insufficient_privilege then raise notice 'ok: students cannot read revenue'; end;
  reset role;
end $$;

-- revenue counts only paid orders
insert into public.orders (id,user_id,status,subtotal_paise,discount_paise,total_paise,paid_at) values
 ('60000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-00000000c001','paid',50000,0,50000,now()),
 ('60000000-0000-0000-0000-0000000000c2','00000000-0000-0000-0000-00000000c001','pending',30000,0,30000,null),
 ('60000000-0000-0000-0000-0000000000c3','00000000-0000-0000-0000-00000000c001','failed',20000,0,20000,null);
select pg_temp.expect((select revenue_paise from public.admin_monthly_revenue(3) order by month desc limit 1) = 50000, 'revenue counts verified paid orders only');
select pg_temp.expect((select count(*) from public.admin_monthly_revenue(6)) = 6, 'revenue series has a row per month, including empty months');
select pg_temp.expect((public.admin_stats() ->> 'revenue_paise')::int = 50000, 'admin_stats revenue = verified paid orders only');
select pg_temp.expect((public.admin_stats() ->> 'paid_orders')::int = 1 and (public.admin_stats() ->> 'orders')::int = 3, 'admin_stats order counts');
rollback;
