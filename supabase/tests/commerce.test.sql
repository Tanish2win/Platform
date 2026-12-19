-- Run only in a disposable database after migrations 0001-0008.
\set ON_ERROR_STOP on
begin;
create or replace function pg_temp.expect(cond boolean,msg text) returns void language plpgsql as $$
begin if cond is distinct from true then raise exception 'FAIL: %',msg; end if; raise notice 'ok: %',msg; end $$;
insert into auth.users(id,email) values ('00000000-0000-0000-0000-0000000000e1','commerce-test@example.test');
insert into courses(id,title,slug,status,price_paise,discount_price_paise) values ('11111111-1111-1111-1111-1111111111e1','Commerce test','commerce-test-paid','published',10000,8000);
insert into coupons(id,code,discount_type,discount_value,usage_limit) values ('22222222-2222-2222-2222-2222222222e1','COMMERCE10','percent',10,1);
create temporary table checkout_test as select public.sb_create_order('00000000-0000-0000-0000-0000000000e1','commerce-test-paid','COMMERCE10') as o;
select pg_temp.expect((select (o->>'total_paise')::int=7200 from checkout_test),'server price and coupon');
select pg_temp.expect((select (o->>'id')=(public.sb_create_order('00000000-0000-0000-0000-0000000000e1','commerce-test-paid','')->>'id') from checkout_test),'repeated checkout returns same pending order');
insert into payments(order_id,provider_order_id,amount_paise) select (o->>'id')::uuid,'order_test',7200 from checkout_test;
do $$ begin
 begin perform public.sb_apply_payment('order_test','pay_test',1,0,'upi');raise exception 'FAIL: wrong amount accepted';
 exception when raise_exception then if sqlerrm not like 'Payment mismatch%' then raise;end if;end;
end $$;
select public.sb_apply_payment('order_test','pay_test',7200,0,'upi');
select public.sb_apply_payment('order_test','pay_test',7200,0,'upi');
select pg_temp.expect((select count(*)=1 from enrollments where user_id='00000000-0000-0000-0000-0000000000e1' and status='active'),'capture creates one enrollment');
select pg_temp.expect((select times_redeemed=1 from coupons where code='COMMERCE10'),'replay does not double redeem coupon');
select public.sb_apply_payment('order_test','pay_test',7200,1000,'upi');
select pg_temp.expect((select status='partially_refunded' from payments where provider_order_id='order_test'),'partial refund');
select public.sb_apply_payment('order_test','pay_test',7200,7200,'upi');
select public.sb_apply_payment('order_test','pay_test',7200,0,'upi');
select pg_temp.expect((select status='refunded' from enrollments where user_id='00000000-0000-0000-0000-0000000000e1'),'full refund revokes access and stale capture cannot restore it');
select pg_temp.expect(not has_function_privilege('authenticated','public.sb_apply_payment(text,text,int,int,text)','execute'),'students cannot fulfil payments');
rollback;
