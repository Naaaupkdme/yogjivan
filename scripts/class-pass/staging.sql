-- Apply only in a separate test project. Never load real contacts in a preview.
begin;
create table public.yj_pass_orders (
 invoice text primary key check(invoice ~ '^INV2(-[A-Z0-9]{4}){4}$'),
 reservation uuid not null unique default gen_random_uuid(),
 checkout_url text,
 -- Only a staff-verified payer can list this booking after authentication.
 payer uuid references auth.users(id),
 format text not null check(format in ('private','group','couples','family')),
 people smallint not null check(case format when 'family' then people in (3,4) when 'couples' then people=2 else people=1 end),
 sessions smallint not null check(sessions between 1 and 192),
 currency text not null check(currency in ('SGD','USD','CAD','GBP','EUR','AUD','VND')),
 minor int not null check(minor between 1 and 1000000000),
 expires timestamptz not null,
 contact uuid, phone text check(phone ~ '^\+[1-9][0-9]{7,14}$'),
 receipt_email text check(receipt_email ~ '^[^[:space:]@,;<>]+@[^[:space:]@,;<>]+\.[^[:space:]@,;<>]+$'),
 consent boolean not null default false,
 state text not null default 'pending' check(state in ('pending','paid','review','closed')),
 checked_at timestamptz, paid_at timestamptz,
 check(not consent or (contact is not null and phone is not null))
);
create index yj_pass_poll on public.yj_pass_orders(checked_at) where state in ('pending','paid');
create table public.yj_pass_contacts (
 contact uuid primary key, stopped boolean not null default false, last_inbound timestamptz
);
create table public.yj_pass_received (message_id text primary key, created_at timestamptz not null default now());
create table public.yj_pass_actions (
 invoice text references public.yj_pass_orders, kind text check(kind in ('pay','welcome','email')),
 outcome text not null default 'held' check(outcome in ('held','claimed','queued','accepted','unknown','skipped')),
 created_at timestamptz not null default now(), primary key(invoice,kind)
);
-- A staff-reviewed adult identity is attached separately to each seat, never inferred from payer.
create table public.yj_pass_seats (
 id uuid primary key default gen_random_uuid(),invoice text not null references public.yj_pass_orders,
 seat smallint not null check(seat between 1 and 4), student uuid not null references auth.users(id),
 teacher uuid not null references auth.users(id), nickname text not null check(length(nickname) between 1 and 48),
 attended smallint not null default 0 check(attended>=0), consent_at timestamptz not null,
 revoked boolean not null default false, unique(invoice,seat), unique(invoice,student), check(student<>teacher)
);
create table public.yj_pass_lessons (
 seat_id uuid references public.yj_pass_seats on delete cascade,
 day date not null check(day<=current_date), lesson smallint not null check(lesson between 1 and 192),
 note text not null check(length(trim(note)) between 1 and 500),
 next text not null check(length(trim(next)) between 1 and 220),
 primary key(seat_id,lesson)
);
create table public.yj_pass_reviews (
 seat_id uuid references public.yj_pass_seats on delete cascade, day date not null check(day<=current_date),
 balance smallint not null check(balance between 0 and 600),
 focus smallint not null check(focus between 1 and 5),
 mobility smallint not null check(mobility between 1 and 5),
 note text not null check(length(note) between 1 and 500),
 next text not null check(length(next) between 1 and 220),
 backbend_cm numeric(5,1) check(backbend_cm between 0 and 300),
 reach_cm numeric(5,1) check(reach_cm between 0 and 300),
 meditation_min smallint check(meditation_min between 0 and 180),
 protocol text check(length(trim(protocol)) between 1 and 64),
 check((backbend_cm is null and reach_cm is null) or protocol is not null),
 primary key(seat_id,day)
);
-- Staff register only reviewed, consented clips of the named adult, never a group call.
create table public.yj_pass_clips (
 id uuid primary key default gen_random_uuid(),
 seat_id uuid not null references public.yj_pass_seats(id),
 title text not null check(length(trim(title)) between 1 and 80),
 permission_at timestamptz not null,
 recorded_at timestamptz not null check(recorded_at<=now() and permission_at<=recorded_at),
 expires timestamptz not null check(expires>recorded_at and expires<=recorded_at+interval '30 days'),
 withdrawn_at timestamptz
);
create table public.yj_pass_activity (
 session_id uuid primary key,
 last_seen timestamptz not null default now(),
 bucket timestamptz not null default now(),
 hits int not null default 1
);
-- The service authenticates the bearer before sending the verified sub/session pair.
-- Only the database owner reads auth.sessions. Never expose that schema to the client.
create function public.yj_pass_session(p_user uuid,p_session uuid)
returns text language plpgsql security definer set search_path='' as $$
declare count_now int;
begin
 if not exists(select 1 from auth.sessions where id=p_session and user_id=p_user
   and created_at>now()-interval '8 hours' and created_at<=now()
   and (not_after is null or not_after>now())) then return 'expired'; end if;
 insert into public.yj_pass_activity as a(session_id) values(p_session)
 on conflict(session_id) do update set
   last_seen=now(),
   hits=case when a.bucket<=now()-interval '1 minute' then 1 else a.hits+1 end,
   bucket=case when a.bucket<=now()-interval '1 minute' then now() else a.bucket end
 where a.last_seen>now()-interval '30 minutes'
 returning hits into count_now;
 if count_now is null then return 'expired'; end if;
 if count_now>40 then return 'limited'; end if;
 return 'ok';
end $$;
do $$ declare t text; begin
 foreach t in array array['yj_pass_lessons','yj_pass_activity','yj_pass_orders','yj_pass_contacts','yj_pass_received','yj_pass_actions','yj_pass_seats','yj_pass_reviews','yj_pass_clips'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on table public.%I from public, anon, authenticated',t);
 execute format('grant select,insert,update on table public.%I to service_role',t);
 end loop;
end $$;
create function public.yj_pass_valid_seat() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='UPDATE' and (old.student<>new.student or old.invoice<>new.invoice or old.seat<>new.seat or old.consent_at<>new.consent_at or (old.revoked and not new.revoked)) then raise exception 'Assignment is immutable'; end if;
 if tg_op='UPDATE' and new.revoked then return new; end if;
 if not exists(select 1 from public.yj_pass_orders where invoice=new.invoice and state='paid' and new.seat<=people and new.attended<=sessions)
 or new.consent_at>now() then raise exception 'Invalid assignment'; end if;
 return new;
end $$;
create trigger yj_check_seat before insert or update of student,invoice,seat,attended,consent_at,revoked on public.yj_pass_seats
 for each row execute function public.yj_pass_valid_seat();

create function public.yj_pass_incoming(p_message text,p_contact uuid,p_at timestamptz,p_kind text)
returns boolean language plpgsql set search_path='' as $$
begin
 insert into public.yj_pass_received(message_id) values(p_message) on conflict do nothing;
 if not found then return false; end if;
 insert into public.yj_pass_contacts as c(contact,stopped,last_inbound)
 values(p_contact,p_kind='stop',case when p_at<=now() and p_kind<>'stop' then p_at end)
 on conflict(contact) do update set stopped=c.stopped or excluded.stopped,
 last_inbound=greatest(c.last_inbound,excluded.last_inbound);
 return p_at between now()-interval '5 minutes' and now() and
 exists(select from public.yj_pass_contacts where contact=p_contact and not stopped and last_inbound=p_at);
end $$;

-- Serialize provider updates. A stale read cannot reopen a settled or disputed invoice.
create function public.yj_pass_record(p_invoice text,p_minor int,p_currency text,p_result text,p_checked timestamptz,p_link text default null)
returns text language plpgsql set search_path='' as $$
declare o public.yj_pass_orders;
begin
 select * into strict o from public.yj_pass_orders where invoice=p_invoice for update;
 if o.checked_at>=p_checked or o.state in ('review','closed') then return 'skip'; end if;
 if o.minor<>p_minor or o.currency<>p_currency or p_result not in ('paid','due','wait') or p_result is null
 or (p_result='due' and (p_link is null or p_link !~ '^https://www[.]sandbox[.]paypal[.]com/invoice/'))
 or (o.state='paid' and p_result<>'paid') or (o.state='pending' and o.expires<=now())
 then update public.yj_pass_orders set state='review',checkout_url=null,checked_at=p_checked where invoice=p_invoice; return 'review'; end if;
 update public.yj_pass_orders set checkout_url=case when p_result='due' then p_link end, checked_at=p_checked,state=case when p_result='paid' then 'paid' else 'pending' end,
 paid_at=case when p_result='paid' then coalesce(paid_at,now()) end where invoice=p_invoice;
 if p_result='paid' and o.state='pending' then
 insert into public.yj_pass_actions(invoice,kind) values(p_invoice,'email'),(p_invoice,'welcome') on conflict do nothing;
 end if;
 return p_result;
end $$;
create function public.yj_pass_claim(p_invoice text,p_kind text,p_contact uuid,p_phone text)
returns boolean language plpgsql set search_path='' as $$
declare o public.yj_pass_orders;
begin
 select * into strict o from public.yj_pass_orders where invoice=p_invoice for update;
 if p_kind not in ('welcome','pay') or not o.consent or o.contact is distinct from p_contact or o.phone is distinct from p_phone
 or o.checked_at is null or o.checked_at<now()-interval '2 minutes' then return false; end if;
 perform 1 from public.yj_pass_contacts where contact=p_contact and not stopped and last_inbound>now()-interval '23 hours 55 minutes' for update;
 if not found then return false; end if;
 if p_kind='pay' and o.state='pending' and o.expires>now() then
 insert into public.yj_pass_actions(invoice,kind,outcome) values(p_invoice,'pay','claimed') on conflict do nothing;
 return found;
 elsif p_kind='welcome' and o.state='paid' and o.paid_at>now()-interval '30 minutes' then
 update public.yj_pass_actions set outcome='claimed' where invoice=p_invoice and kind='welcome' and outcome='held';
 return found;
 end if;
 return false;
end $$;
create function public.yj_pass_email(p_invoice text,p_test_email text,p_portal text) returns boolean language plpgsql set search_path='' as $$
declare o public.yj_pass_orders; mid uuid:=gen_random_uuid(); body text;
begin
 select * into strict o from public.yj_pass_orders where invoice=p_invoice for update;
 if p_portal is null or p_portal !~ '^https://[a-z0-9.-]+/class-pass$' or o.state<>'paid' or o.receipt_email is null or o.receipt_email is distinct from p_test_email or o.paid_at<now()-interval '30 minutes' then return false; end if;
 update public.yj_pass_actions set outcome='queued' where invoice=p_invoice and kind='email' and outcome='held';
 if not found then return false; end if;
 body:='[Sandbox test] Thank you for your payment to Yog Jivan. Your teacher will confirm your class time separately. Sign in with your confirmed booking email to view your classes. Individual reports require a separate assignment for each adult.';
 perform public.enqueue_email('transactional_emails',jsonb_build_object(
 'message_id',mid,'run_id',mid,'idempotency_key','yj-pass-'||o.reservation::text,'to',o.receipt_email,
 'from','Yog Jivan <noreply@yogjivan.com>','sender_domain','notify.yogjivan.com','purpose','transactional','label','class_pass_paid',
 'subject','[Test] Yog Jivan · Payment received','queued_at',now(),'text',body||' '||p_portal,
 'html','<h2>Yog Jivan</h2><p>'||body||'</p><p><a href="' ||p_portal||'">Access my classes</a></p>'));
 return true;
end $$;
-- Only the server supplies p_teacher, taken from the verified session.
create function public.yj_pass_lesson(p_teacher uuid,p_seat uuid,p_day date,p_attended int,p_note text,p_next text)
returns boolean language plpgsql set search_path='' as $$
begin
 perform 1 from public.yj_pass_seats s join public.yj_pass_orders o using(invoice)
 where s.id=p_seat and s.teacher=p_teacher and not s.revoked and o.state='paid'
 and o.format in ('private','couples') and s.seat<=o.people
 and p_day between s.consent_at::date and current_date and p_attended=s.attended+1 and p_attended<=o.sessions
 and length(trim(p_note))>0 and length(trim(p_next))>0 for update;
 if not found then return false; end if;
 insert into public.yj_pass_lessons values(p_seat,p_day,p_attended,p_note,p_next) on conflict do nothing;
 if not found then return false; end if;
 update public.yj_pass_seats set attended=p_attended where id=p_seat;
 return true;
end $$;
create function public.yj_pass_checkin(p_teacher uuid,p_seat uuid,p_day date,p_attended int,p_balance int,p_focus int,p_mobility int,p_note text,p_next text,p_backbend_cm numeric default null,p_reach_cm numeric default null,p_meditation_min int default null,p_protocol text default null)
returns boolean language plpgsql set search_path='' as $$
begin
 perform 1 from public.yj_pass_seats s join public.yj_pass_orders o using(invoice)
 where s.id=p_seat and s.teacher=p_teacher and not s.revoked and o.state='paid'
 and p_day between s.consent_at::date and current_date and p_attended between greatest(1,s.attended) and o.sessions
 and length(trim(p_note))>0 and length(trim(p_next))>0 for update;
 if not found then return false; end if;
 insert into public.yj_pass_reviews values(p_seat,p_day,p_balance,p_focus,p_mobility,p_note,p_next,p_backbend_cm,p_reach_cm,p_meditation_min,p_protocol)
 on conflict do nothing;
 if not found then return false; end if;
 update public.yj_pass_seats set attended=p_attended where id=p_seat;
 return true;
end $$;

create function public.yj_pass_roster(p_teacher uuid) returns jsonb language sql stable set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('seat',s.id,'name',s.nickname,'format',o.format,'sessions',o.sessions,
 'attended',s.attended,'start',s.consent_at::date) order by s.nickname,s.id),'[]'::jsonb)
 from public.yj_pass_seats s join public.yj_pass_orders o using(invoice)
 where s.teacher=p_teacher and not s.revoked and o.state='paid' and s.seat<=o.people
$$;
create function public.yj_pass_clip(p_user uuid,p_clip uuid) returns text language sql stable set search_path='' as $$
 select c.id::text||'.mp4' from public.yj_pass_clips c join public.yj_pass_seats s on s.id=c.seat_id join public.yj_pass_orders o using(invoice)
 where c.id=p_clip and s.student=p_user and not s.revoked and o.state='paid' and s.seat<=o.people
 and c.withdrawn_at is null and c.recorded_at>=s.consent_at and c.expires>now()+interval '1 minute'
$$;
create function public.yj_pass_reports(p_user uuid) returns jsonb language sql stable set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('format',o.format,'name',s.nickname,'sessions',o.sessions,'attended',s.attended,
 'lessons',coalesce((select jsonb_agg(to_jsonb(l)-'seat_id' order by l.lesson desc) from public.yj_pass_lessons l where l.seat_id=s.id),'[]'::jsonb),
 'clips',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'title',c.title,'expires',c.expires) order by c.recorded_at desc) from public.yj_pass_clips c where c.seat_id=s.id and c.withdrawn_at is null and c.recorded_at>=s.consent_at and c.expires>now()+interval '1 minute'),'[]'::jsonb),
 'reviews',coalesce((select jsonb_agg(to_jsonb(r)-'seat_id' order by r.day) from public.yj_pass_reviews r where r.seat_id=s.id),'[]'::jsonb))
 order by o.paid_at desc),'[]'::jsonb)
 from public.yj_pass_seats s join public.yj_pass_orders o using(invoice)
 where s.student=p_user and not s.revoked and o.state='paid' and s.seat<=o.people
$$;
do $$ declare fn regprocedure; begin
 for fn in select oid::regprocedure from pg_proc where pronamespace='public'::regnamespace and proname in
 ('yj_pass_lesson','yj_pass_session','yj_pass_clip','yj_pass_roster','yj_pass_checkin','yj_pass_reports','yj_pass_record','yj_pass_claim','yj_pass_incoming','yj_pass_email','yj_pass_valid_seat') loop
 execute format('revoke all on function %s from public,anon,authenticated',fn);
 execute format('grant execute on function %s to service_role',fn);
 end loop;
end $$;
commit;
