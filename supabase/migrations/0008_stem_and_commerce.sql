-- Apply after 0007. External calls are made on the server only.
create table public.stem_sync (
  name text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.stem_sync enable row level security;
create policy stem_sync_read on public.stem_sync for select to anon, authenticated using (true);
grant select on public.stem_sync to anon, authenticated;
grant all on public.stem_sync to service_role;
insert into public.roles(name,description) values ('teacher','Teacher portal'),('parent','Parent portal') on conflict do nothing;
create table public.parent_links (
 parent_id uuid references public.profiles(id) on delete cascade,
 student_id uuid references public.profiles(id) on delete cascade,
 primary key(parent_id,student_id), check(parent_id<>student_id)
);
alter table public.parent_links enable row level security;
grant all on public.parent_links to service_role;
create table public.live_sessions (
 id uuid primary key default gen_random_uuid(),
 teacher_id uuid not null references public.profiles(id) on delete cascade,
 title text not null check(length(title) between 1 and 160),
 grade int not null check(grade between 9 and 12),
 subject text not null,
 starts_at timestamptz not null,
 join_url text not null,
 recording_url text,
 created_at timestamptz not null default now()
);
alter table public.live_sessions enable row level security;
grant all on public.live_sessions to service_role;
create table public.teacher_assignments (
 id uuid primary key default gen_random_uuid(),
 teacher_id uuid not null references public.profiles(id) on delete cascade,
 title text not null,
 instructions text not null,
 grade int not null check(grade between 9 and 12),
 due_at date not null
);
alter table public.teacher_assignments enable row level security;
grant all on public.teacher_assignments to service_role;

-- Transactional order creation: price and coupon are determined by Postgres.
create or replace function public.sb_create_order(p_user uuid,p_slug text,p_code text)
returns jsonb language plpgsql set search_path=public,extensions as $$
declare c courses%rowtype; cp coupons%rowtype; o orders%rowtype; v_price int; v_discount int:=0;
begin
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,0));
 if not exists(select 1 from profiles where id=p_user and status='active') then raise exception 'Inactive account'; end if;
 select * into c from courses where slug=p_slug and status='published';
 if not found then raise exception 'Course unavailable'; end if;
 if exists(select 1 from enrollments where user_id=p_user and course_id=c.id and status='active') then raise exception 'Already enrolled'; end if;
 v_price:=coalesce(c.discount_price_paise,c.price_paise);
 if v_price<=0 then raise exception 'Use free enrolment'; end if;
 -- Existing pending order must be reconciled before creating a replacement.
 select a.* into o from orders a join order_items i on i.order_id=a.id where a.user_id=p_user and i.course_id=c.id and a.status='pending' order by a.created_at desc limit 1;
 if found then return to_jsonb(o); end if;
 if nullif(trim(p_code),'') is not null then
  select * into cp from coupons where code=trim(p_code)::citext for update;
  if not found or not cp.is_active or (cp.starts_at is not null and cp.starts_at>now()) or (cp.expires_at is not null and cp.expires_at<=now()) then raise exception 'Invalid coupon'; end if;
  if exists(select 1 from coupon_courses where coupon_id=cp.id) and not exists(select 1 from coupon_courses where coupon_id=cp.id and course_id=c.id) then raise exception 'Coupon not applicable'; end if;
  if cp.usage_limit is not null and (select count(*) from orders where coupon_id=cp.id and status in ('pending','paid','refunded','partially_refunded'))>=cp.usage_limit then raise exception 'Coupon exhausted'; end if;
  if (select count(*) from orders where coupon_id=cp.id and user_id=p_user and status in ('pending','paid','refunded','partially_refunded'))>=cp.per_user_limit then raise exception 'Coupon limit reached'; end if;
  v_discount:=least(v_price,case when cp.discount_type='percent' then (v_price::bigint*cp.discount_value/100)::int else cp.discount_value end,coalesce(cp.max_discount_paise,v_price));
 end if;
 if v_price-v_discount<100 then raise exception 'Discounted amount must be at least INR 1; use a free course instead'; end if;
 insert into orders(user_id,subtotal_paise,discount_paise,total_paise,coupon_id) values(p_user,v_price,v_discount,v_price-v_discount,cp.id) returning * into o;
 insert into order_items(order_id,course_id,title,price_paise) values(o.id,c.id,c.title,v_price);
 return to_jsonb(o);
end $$;
revoke all on function public.sb_create_order(uuid,text,text) from public,anon,authenticated;
grant execute on function public.sb_create_order(uuid,text,text) to service_role;

-- Apply canonical provider payment state atomically, including replay and refunds.
create or replace function public.sb_apply_payment(p_order text,p_payment text,p_amount int,p_refunded int,p_method text)
returns uuid language plpgsql set search_path=public as $$
declare p payments%rowtype; o orders%rowtype;
begin
 select * into p from payments where provider='razorpay' and provider_order_id=p_order for update;
 if not found then raise exception 'Unknown provider order'; end if;
 select * into o from orders where id=p.order_id for update;
 if o.total_paise<>p_amount or p.amount_paise<>p_amount or p_refunded<0 or p_refunded>p_amount or (p.provider_payment_id is not null and p.provider_payment_id<>p_payment) then raise exception 'Payment mismatch'; end if;
 if p.refunded_paise>p_refunded then return o.id; end if;
 update payments set provider_payment_id=p_payment,method=p_method,refunded_paise=p_refunded,status=case when p_refunded=p_amount then 'refunded'::payment_status when p_refunded>0 then 'partially_refunded'::payment_status else 'captured'::payment_status end where id=p.id;
 update orders set paid_at=coalesce(paid_at,now()),status=case when p_refunded=p_amount then 'refunded'::order_status when p_refunded>0 then 'partially_refunded'::order_status else 'paid'::order_status end where id=o.id;
 if o.coupon_id is not null then
  insert into coupon_redemptions(coupon_id,user_id,order_id) values(o.coupon_id,o.user_id,o.id) on conflict(order_id) do nothing;
  if found then update coupons set times_redeemed=times_redeemed+1 where id=o.coupon_id; end if;
 end if;
 if p_refunded=p_amount then
  update enrollments set status='refunded' where order_item_id in (select id from order_items where order_id=o.id);
 else
  insert into enrollments(user_id,course_id,order_item_id,status)
  select o.user_id,course_id,id,'active' from order_items where order_id=o.id and course_id is not null
  on conflict(user_id,course_id) do update set status='active',order_item_id=excluded.order_item_id where enrollments.status<>'active';
 end if;
 return o.id;
end $$;
revoke all on function public.sb_apply_payment(text,text,int,int,text) from public,anon,authenticated;
grant execute on function public.sb_apply_payment(text,text,int,int,text) to service_role;
-- One gateway order per local order, prevents concurrent double creation.
create unique index sb_one_razorpay_order on public.payments(order_id) where provider='razorpay';
alter table public.orders add column receipt_email_sent_at timestamptz;
