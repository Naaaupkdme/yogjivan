-- Operator review only. Run in an isolated staging database first. No application role grants.
-- A website request is not a reservation. One row per accepted lead + local teaching occurrence.
begin;
create schema if not exists yj_group_ops;
revoke all on schema yj_group_ops from public, anon, authenticated;
-- Reject older prototypes with the retired E room rather than reassigning historical seats.
create table if not exists yj_group_ops.jan27 (
  lead_id uuid references public.leads(id) on delete cascade,
  slot text not null check (slot in ('A','B','C','D')),
  lesson smallint not null check (lesson between 1 and 16),
  seat smallint check (seat between 1 and 8),
  requested_at timestamptz not null default now(),
  confirmed_at timestamptz,
  attended_at timestamptz,
  paid_at timestamptz,
  primary key(lead_id,lesson),
  unique(slot, lesson, seat),
  check ((seat is null) = (confirmed_at is null)),
  check (attended_at is null or seat is not null)
);
alter table yj_group_ops.jan27 drop constraint if exists jan27_slot_check;
alter table yj_group_ops.jan27 add constraint jan27_slot_check check (slot in ('A','B','C','D'));
alter table yj_group_ops.jan27 enable row level security;
revoke all on yj_group_ops.jan27 from public, anon, authenticated;
-- Only call after staff have verified the requested batch and actual availability.
-- For trials pass just the agreed occurrence. For a pack pass all relevant occurrences in a single call.
create or replace function yj_group_ops.allocate(p_id uuid, p_lessons int[])
returns text language plpgsql security invoker set search_path=pg_catalog as $$
declare
  s text; plan text; n int; free_seat int; blocked boolean := false;
begin
  select meta->>'group_slot',meta->>'group_plan' into s,plan
    from public.leads where id=p_id and archived is not true
    and meta->>'funnel'='online_group_inline' and meta->>'group_cycle'='2027-01' for update;
  if s is null or s not in ('A','B','C','D') or plan is null or plan not in
    ('essential8','complete16','complete48','complete96','complete192')
    or coalesce(cardinality(p_lessons),0) not between 1 and 16
    or (select count(distinct i) from unnest(p_lessons) i) <> cardinality(p_lessons)
    or exists (select 1 from unnest(p_lessons) i where i not between 1 and 16 or (plan='essential8' and i%2=0))
    then raise exception 'Check request and teaching dates'; end if;
  perform pg_advisory_xact_lock(202701,ascii(s));
  if exists(select 1 from yj_group_ops.jan27 where lead_id=p_id and slot<>s)
    then raise exception 'Resolve prior group before switching'; end if;
  foreach n in array p_lessons loop
    insert into yj_group_ops.jan27(lead_id,slot,lesson) values (p_id,s,n) on conflict(lead_id,lesson) do nothing;
    if (select count(*) from yj_group_ops.jan27 where slot=s and lesson=n and seat is not null and lead_id<>p_id)>=8
      then blocked := true; end if;
  end loop;
  if blocked then return 'waitlisted'; end if;
  foreach n in array p_lessons loop
    select i into free_seat from generate_series(1,8) i where not exists
      (select 1 from yj_group_ops.jan27 where slot=s and lesson=n and seat=i) order by i limit 1;
    update yj_group_ops.jan27 set seat=free_seat,confirmed_at=clock_timestamp()
      where lead_id=p_id and lesson=n and seat is null;
  end loop;
  return 'confirmed';
end $$;
revoke all on function yj_group_ops.allocate(uuid,int[]) from public, anon, authenticated;
-- Demand by local time. An enquiry count is not a count of unique customers or completed orders.
create or replace view yj_group_ops.requests with (security_invoker=true) as
select meta->>'group_city' as city, meta->>'group_zone' as zone, meta->>'group_slot' as batch,
  meta->>'group_time' as local_time, meta->>'group_days' as local_days, meta->>'group_plan' as pack,
  count(*) as requests, meta->>'group_interest' as interest
from public.leads where archived is not true and meta->>'funnel'='online_group_inline'
and meta->>'group_cycle' in ('2027-01','future') group by 1,2,3,4,5,6,8;
revoke all on yj_group_ops.requests from public, anon, authenticated;
commit;
