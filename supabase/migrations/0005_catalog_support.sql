-- Studybelike Phase 2: catalogue support (popularity, effective price, search).
create extension if not exists pg_trgm;

-- Price the student actually pays; generated so filters/sorts can use an index.
alter table public.courses
  add column effective_price_paise int generated always as (coalesce(discount_price_paise, price_paise)) stored;

-- Public-safe popularity counter (enrollments themselves are private under RLS).
alter table public.courses add column enrollment_count int not null default 0 check (enrollment_count >= 0);

create or replace function public.refresh_enrollment_count() returns trigger
language plpgsql security definer set search_path = '' as $$
declare cid uuid;
begin
  foreach cid in array array[
    case when tg_op = 'DELETE' then null else new.course_id end,
    case when tg_op = 'INSERT' then null else old.course_id end
  ] loop
    if cid is not null then
      update public.courses c set enrollment_count =
        (select count(*) from public.enrollments e where e.course_id = c.id and e.status = 'active')
      where c.id = cid;
    end if;
  end loop;
  return null;
end $$;
create trigger enrollments_count after insert or update of status, course_id or delete on public.enrollments
  for each row execute function public.refresh_enrollment_count();

create index courses_title_trgm_idx on public.courses using gin (title gin_trgm_ops);
create index courses_price_idx      on public.courses (effective_price_paise) where status = 'published';
create index courses_popular_idx    on public.courses (enrollment_count desc) where status = 'published';

-- Marketing-safe list of what a course includes: titles and kinds only, never file paths.
create or replace function public.course_resource_titles(cid uuid)
returns table (title text, kind public.resource_kind)
language sql stable security definer set search_path = '' as $$
  select r.title, r.kind from public.resources r
  join public.courses c on c.id = r.course_id
  where r.course_id = cid and r.is_published and c.status = 'published'
  order by r.created_at;
$$;
