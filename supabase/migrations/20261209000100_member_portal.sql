-- Member portal staging migration. No catalogue seeded and no live gateway calls.
-- 1. Role enumeration and helper types
DO $$ BEGIN
  CREATE TYPE public.member_role AS ENUM ('member', 'teacher', 'staff', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.member_order_status AS ENUM (
    'created',
    'pending',
    'paid',
    'failed',
    'refunded',
    'disputed'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.credit_entry_type AS ENUM (
    'grant',
    'reserve',
    'consume',
    'release',
    'adjust',
    'expire',
    'refund_hold'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.member_booking_type AS ENUM ('demo', 'pack_session');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.member_booking_status AS ENUM (
    'booked',
    'completed',
    'cancelled_eligible',
    'cancelled_late',
    'no_show',
    'teacher_cancelled'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 2. Versioned Offers (authoritative price & pack terms in integer minor units)
CREATE TABLE IF NOT EXISTS public.member_offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  title TEXT NOT NULL,
  format TEXT NOT NULL CHECK (format IN ('private_solo', 'private_couples', 'private_family', 'demo')),
  sessions_count INTEGER NOT NULL CHECK (sessions_count >= 1),
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes >= 15 AND duration_minutes <= 180),
  amount_cents INTEGER NOT NULL CHECK (amount_cents >= 0),
  currency TEXT NOT NULL DEFAULT 'USD' CHECK (currency IN ('USD', 'GBP', 'EUR', 'VND', 'INR')),
  validity_days INTEGER CHECK (validity_days IS NULL OR validity_days > 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  effective_from TIMESTAMPTZ NOT NULL DEFAULT now(),
  effective_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (slug, version)
);

-- 3. Member / Teacher / Staff Profiles (separate member_code from auth_user_id & CRM lead_id)
CREATE TABLE IF NOT EXISTS public.member_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  member_code TEXT UNIQUE NOT NULL CHECK (member_code ~ '^YJ-[MTS]-[0-9]{4,}$'),
  lead_id UUID REFERENCES public.leads(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL CHECK (length(btrim(full_name)) BETWEEN 1 AND 120),
  email TEXT,
  phone TEXT,
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'vi')),
  iana_timezone TEXT NOT NULL DEFAULT 'Europe/London',
  role public.member_role NOT NULL DEFAULT 'member',
  assigned_teacher_id UUID REFERENCES public.member_profiles(id) ON DELETE SET NULL,
  service_notifications_opt_in BOOLEAN NOT NULL DEFAULT false,
  marketing_opt_in BOOLEAN NOT NULL DEFAULT false,
  consent_purpose TEXT,
  consent_recorded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Staff-verified payment orders
CREATE TABLE IF NOT EXISTS public.member_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL REFERENCES public.member_profiles(id) ON DELETE RESTRICT,
  offer_id UUID NOT NULL REFERENCES public.member_offers(id) ON DELETE RESTRICT,
  offer_version INTEGER NOT NULL,
  expected_amount_cents INTEGER NOT NULL CHECK (expected_amount_cents >= 0),
  captured_amount_cents INTEGER CHECK (captured_amount_cents IS NULL OR captured_amount_cents >= 0),
  currency TEXT NOT NULL CHECK (currency IN ('USD', 'GBP', 'EUR', 'VND', 'INR')),
  provider_order_id TEXT UNIQUE,
  status public.member_order_status NOT NULL DEFAULT 'created',
  receipt_reference TEXT,
  expires_at TIMESTAMPTZ,
  paid_at TIMESTAMPTZ,
  frozen_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Append-Only Credit Ledger (sum(delta) == available_to_book; reserve = -1, consume = 0, release = +1)
CREATE TABLE IF NOT EXISTS public.member_credit_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL REFERENCES public.member_profiles(id) ON DELETE RESTRICT,
  order_id UUID REFERENCES public.member_orders(id) ON DELETE RESTRICT,
  booking_id UUID,
  entry_type public.credit_entry_type NOT NULL,
  delta INTEGER NOT NULL,
  idempotency_key TEXT UNIQUE NOT NULL,
  actor_profile_id UUID REFERENCES public.member_profiles(id) ON DELETE SET NULL,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_credit_ledger_member_order
  ON public.member_credit_ledger(member_id, order_id, created_at);

-- 6. Bookings (retry-safe via (member_id, client_request_id); recording OFF by default)
CREATE TABLE IF NOT EXISTS public.member_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL REFERENCES public.member_profiles(id) ON DELETE RESTRICT,
  teacher_id UUID REFERENCES public.member_profiles(id) ON DELETE SET NULL,
  order_id UUID REFERENCES public.member_orders(id) ON DELETE RESTRICT,
  client_request_id TEXT,
  booking_type public.member_booking_type NOT NULL DEFAULT 'pack_session',
  status public.member_booking_status NOT NULL DEFAULT 'booked',
  starts_at TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 60 CHECK (duration_minutes BETWEEN 15 AND 180),
  member_timezone TEXT NOT NULL,
  teacher_timezone TEXT NOT NULL DEFAULT 'Asia/Ho_Chi_Minh',
  calendar_event_id TEXT UNIQUE,
  calendar_request_id TEXT UNIQUE,
  meet_url TEXT,
  recording_allowed BOOLEAN NOT NULL DEFAULT false,
  recording_url_expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_member_client_req
  ON public.member_bookings(member_id, client_request_id)
  WHERE client_request_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.member_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_profile_id UUID REFERENCES public.member_profiles(id) ON DELETE SET NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. Row-Level Security & Least-Privilege Grants (deny anon completely; deny direct mutations)
ALTER TABLE public.member_offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.member_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.member_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.member_credit_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.member_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.member_audit_log ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.member_offers, public.member_profiles, public.member_orders,
  public.member_credit_ledger, public.member_bookings, public.member_audit_log
  FROM PUBLIC, anon, authenticated;

GRANT ALL ON public.member_offers, public.member_profiles, public.member_orders,
  public.member_credit_ledger, public.member_bookings, public.member_audit_log
  TO service_role;

CREATE INDEX idx_member_portal_booking_member_time ON public.member_bookings(member_id, starts_at);
CREATE INDEX idx_member_portal_booking_teacher_time ON public.member_bookings(teacher_id, starts_at);

CREATE FUNCTION public.member_portal_snapshot()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  profile public.member_profiles%ROWTYPE;
BEGIN
  SELECT * INTO profile FROM public.member_profiles WHERE auth_user_id = auth.uid();
  IF NOT FOUND THEN RETURN NULL; END IF;
  RETURN jsonb_build_object(
    'name', profile.full_name, 'code', profile.member_code, 'role', profile.role,
    'timezone', profile.iana_timezone,
    'teacher', (SELECT full_name FROM public.member_profiles WHERE id = profile.assigned_teacher_id),
    'packages', (
      SELECT coalesce(jsonb_agg(package_info ORDER BY created_at DESC), '[]'::jsonb)
      FROM (
        SELECT o.created_at, jsonb_build_object(
          'id', o.id, 'title', f.title, 'total', f.sessions_count, 'status', o.status,
          'expiresAt', o.expires_at, 'frozen', o.frozen_reason IS NOT NULL,
          'available', greatest(0, coalesce((SELECT sum(delta) FROM public.member_credit_ledger WHERE order_id = o.id), 0)),
          'completed', (SELECT count(*) FROM public.member_bookings WHERE order_id = o.id AND status = 'completed'),
          'reserved', (SELECT count(*) FROM public.member_bookings WHERE order_id = o.id AND status = 'booked')
        ) AS package_info
        FROM public.member_orders o JOIN public.member_offers f ON f.id = o.offer_id
        WHERE o.member_id = profile.id AND profile.role = 'member'
        ORDER BY o.created_at DESC, o.id LIMIT 24
      ) packages
    ),
    'sessions', (
      SELECT coalesce(jsonb_agg(to_jsonb(s) ORDER BY s."startsAt"), '[]'::jsonb)
      FROM (
        SELECT b.id, b.starts_at AS "startsAt", b.duration_minutes AS duration, b.status,
          b.booking_type AS kind, p.full_name AS teacher,
          CASE WHEN profile.role = 'teacher' THEN m.full_name END AS participant,
          CASE WHEN b.status = 'booked' AND now() BETWEEN b.starts_at - interval '24 hours'
            AND b.starts_at + (b.duration_minutes + 30) * interval '1 minute'
            AND b.meet_url ~ '^https://meet\.google\.com/[a-z]{3}-[a-z]{4}-[a-z]{3}$'
            THEN b.meet_url END AS "meetUrl"
        FROM public.member_bookings b JOIN public.member_profiles m ON m.id = b.member_id
          LEFT JOIN public.member_profiles p ON p.id = b.teacher_id
        WHERE (profile.role = 'member' AND b.member_id = profile.id)
          OR (profile.role = 'teacher' AND b.teacher_id = profile.id)
        ORDER BY (b.status = 'booked' AND b.starts_at >= now() - interval '1 day') DESC, b.starts_at DESC, b.id
        LIMIT 80
      ) s
    )
  );
END $$;

CREATE FUNCTION public.member_portal_staff_actor()
RETURNS uuid LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE result uuid;
BEGIN
  SELECT id INTO result FROM public.member_profiles
  WHERE auth_user_id = auth.uid() AND role IN ('staff', 'admin');
  IF result IS NULL OR auth.jwt()->>'aal' IS DISTINCT FROM 'aal2' THEN
    RAISE EXCEPTION 'Staff access with MFA required' USING ERRCODE = '42501';
  END IF;
  RETURN result;
END $$;

CREATE FUNCTION public.member_portal_staff_roster()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM public.member_portal_staff_actor();
  RETURN jsonb_build_object(
    'members', coalesce((
      SELECT jsonb_agg(to_jsonb(m) ORDER BY m.name) FROM (
        SELECT id, full_name AS name, member_code AS code, assigned_teacher_id AS "teacherId"
        FROM public.member_profiles WHERE role = 'member' AND auth_user_id IS NOT NULL ORDER BY full_name,id LIMIT 200
      ) m
    ), '[]'::jsonb),
    'teachers', coalesce((
      SELECT jsonb_agg(to_jsonb(t) ORDER BY t.name) FROM (
        SELECT id, full_name AS name FROM public.member_profiles WHERE role = 'teacher' AND auth_user_id IS NOT NULL ORDER BY full_name,id LIMIT 100
      ) t
    ), '[]'::jsonb)
  );
END $$;

CREATE FUNCTION public.member_portal_link_member(p_email text, p_name text, p_timezone text, p_teacher uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor uuid := public.member_portal_staff_actor();
  v_user uuid;
  v_member uuid;
BEGIN
  IF p_name IS NULL OR length(btrim(p_name)) NOT BETWEEN 1 AND 120 OR NOT EXISTS
    (SELECT 1 FROM pg_catalog.pg_timezone_names WHERE name = p_timezone) THEN
    RAISE EXCEPTION 'Invalid name or timezone';
  END IF;
  SELECT id INTO STRICT v_user FROM auth.users
    WHERE lower(email) = lower(btrim(p_email)) AND email_confirmed_at IS NOT NULL AND deleted_at IS NULL;
  PERFORM 1 FROM public.member_profiles WHERE id = p_teacher AND role = 'teacher' AND auth_user_id IS NOT NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'An active teacher is required'; END IF;
  INSERT INTO public.member_profiles (auth_user_id, member_code, full_name, iana_timezone, role, assigned_teacher_id)
  VALUES (v_user, 'YJ-M-' || nextval('public.member_portal_code_seq'::regclass), btrim(p_name), p_timezone, 'member', p_teacher)
  ON CONFLICT (auth_user_id) DO UPDATE SET full_name = excluded.full_name, iana_timezone = excluded.iana_timezone,
    assigned_teacher_id = excluded.assigned_teacher_id, updated_at = now()
    WHERE member_profiles.role = 'member' AND (
      member_profiles.assigned_teacher_id IS NOT DISTINCT FROM excluded.assigned_teacher_id
      OR NOT EXISTS (
        SELECT 1 FROM public.member_bookings
        WHERE member_id = member_profiles.id AND status = 'booked' AND starts_at >= now()
      )
    )
  RETURNING id INTO v_member;
  IF v_member IS NULL THEN RAISE EXCEPTION 'Account has another role or future sessions with its current teacher'; END IF;
  INSERT INTO public.member_audit_log(actor_profile_id, actor_role, action, target_type, target_id)
  VALUES (actor,'staff','profile_linked','member',v_member::text);
END $$;

CREATE SEQUENCE public.member_portal_code_seq START WITH 1000;
REVOKE ALL ON SEQUENCE public.member_portal_code_seq FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.member_portal_record_package(
  p_member uuid, p_title text, p_count integer, p_minutes integer, p_amount integer,
  p_currency text, p_receipt text, p_expires timestamptz
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor uuid := public.member_portal_staff_actor();
  v_offer uuid;
  v_order uuid;
  previous record;
  ref text := upper(btrim(p_receipt));
BEGIN
  IF p_title IS NULL OR p_count IS NULL OR p_minutes IS NULL OR p_amount IS NULL
    OR p_currency IS NULL OR ref IS NULL OR length(btrim(p_title)) NOT BETWEEN 1 AND 120 OR p_count NOT BETWEEN 1 AND 100
    OR p_minutes NOT BETWEEN 15 AND 180 OR p_amount NOT BETWEEN 1 AND 1000000000
    OR p_currency NOT IN ('USD','GBP','EUR','VND','INR') OR ref !~ '^[A-Z0-9][A-Z0-9._:/-]{3,79}$'
    OR (p_expires IS NOT NULL AND p_expires <= now()) THEN
    RAISE EXCEPTION 'Invalid package or receipt';
  END IF;
  PERFORM 1 FROM public.member_profiles WHERE id = p_member AND role = 'member' AND auth_user_id IS NOT NULL FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Active member required'; END IF;
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('member-receipt:' || ref, 0));
  SELECT o.member_id, o.expected_amount_cents, o.currency, o.expires_at, f.title, f.sessions_count, f.duration_minutes INTO previous
    FROM public.member_orders o JOIN public.member_offers f ON f.id = o.offer_id WHERE o.provider_order_id = 'manual:' || ref;
  IF FOUND THEN
    IF ROW(previous.member_id, previous.expected_amount_cents, previous.currency, previous.expires_at,
        previous.title, previous.sessions_count, previous.duration_minutes)
      IS DISTINCT FROM ROW(p_member,p_amount,p_currency,p_expires,btrim(p_title),p_count,p_minutes) THEN
      RAISE EXCEPTION 'Receipt already applied with different details';
    END IF;
    RETURN;
  END IF;
  INSERT INTO public.member_offers(slug,title,format,sessions_count,duration_minutes,amount_cents,currency,is_active)
  VALUES ('manual-' || gen_random_uuid(), btrim(p_title),'private_solo',p_count,p_minutes,p_amount,p_currency,false)
  RETURNING id INTO v_offer;
  INSERT INTO public.member_orders(member_id,offer_id,offer_version,expected_amount_cents,captured_amount_cents,currency,
    provider_order_id,status,receipt_reference,expires_at,paid_at)
  VALUES (p_member,v_offer,1,p_amount,p_amount,p_currency,'manual:' || ref,'paid',ref,p_expires,now())
  RETURNING id INTO v_order;
  INSERT INTO public.member_credit_ledger(member_id,order_id,entry_type,delta,idempotency_key,actor_profile_id,reason)
  VALUES (p_member,v_order,'grant',p_count,'staff-receipt:' || ref,actor,'Staff verified cleared payment');
  INSERT INTO public.member_audit_log(actor_profile_id,actor_role,action,target_type,target_id)
  VALUES (actor,'staff','verified_receipt_recorded','order',v_order::text);
END $$;

CREATE FUNCTION public.member_portal_staff_member(p_member uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM public.member_portal_staff_actor();
  IF NOT EXISTS(SELECT 1 FROM public.member_profiles WHERE id = p_member AND role = 'member') THEN
    RAISE EXCEPTION 'Member unavailable';
  END IF;
  RETURN jsonb_build_object(
    'packages', coalesce((
      SELECT jsonb_agg(to_jsonb(x)) FROM (
        SELECT o.id, f.title, f.duration_minutes AS duration, o.expires_at AS "expiresAt",
          coalesce((SELECT sum(delta) FROM public.member_credit_ledger WHERE order_id = o.id), 0) AS available
        FROM public.member_orders o JOIN public.member_offers f ON f.id = o.offer_id
        WHERE o.member_id = p_member AND o.status = 'paid' AND o.frozen_reason IS NULL
          AND (o.expires_at IS NULL OR o.expires_at > now())
        ORDER BY o.created_at DESC,o.id LIMIT 24
      ) x
    ), '[]'::jsonb),
    'sessions', coalesce((
      SELECT jsonb_agg(to_jsonb(x) ORDER BY x."startsAt") FROM (
        SELECT b.id,b.starts_at AS "startsAt",b.duration_minutes AS duration,b.status,b.booking_type AS kind,p.full_name AS teacher
        FROM public.member_bookings b LEFT JOIN public.member_profiles p ON p.id = b.teacher_id
        WHERE b.member_id = p_member
        ORDER BY (b.status = 'booked') DESC,b.starts_at DESC,b.id LIMIT 80
      ) x
    ), '[]'::jsonb)
  );
END $$;

CREATE FUNCTION public.member_portal_schedule(
  p_member uuid,p_order uuid,p_start timestamptz,p_meet text,p_request uuid
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor uuid := public.member_portal_staff_actor();
  m public.member_profiles%ROWTYPE;
  t public.member_profiles%ROWTYPE;
  previous public.member_bookings%ROWTYPE;
  minutes integer := 60;
  event_id uuid;
BEGIN
  SELECT * INTO STRICT m FROM public.member_profiles WHERE id=p_member AND role='member' AND auth_user_id IS NOT NULL FOR UPDATE;
  SELECT * INTO previous FROM public.member_bookings WHERE member_id=p_member AND client_request_id=p_request::text;
  IF FOUND THEN
    IF ROW(previous.order_id,previous.starts_at,previous.meet_url) IS DISTINCT FROM ROW(p_order,p_start,p_meet) THEN
      RAISE EXCEPTION 'Request already saved with different details';
    END IF;
    RETURN;
  END IF;
  IF p_request IS NULL OR p_start IS NULL OR p_start <= now() OR p_start > now()+interval '1 year'
    OR coalesce(p_meet,'') !~ '^https://meet\.google\.com/[a-z]{3}-[a-z]{4}-[a-z]{3}$' THEN
    RAISE EXCEPTION 'A future time and a Google Meet link are required';
  END IF;
  SELECT * INTO STRICT t FROM public.member_profiles WHERE id=m.assigned_teacher_id AND role='teacher' AND auth_user_id IS NOT NULL FOR UPDATE;
  IF p_order IS NOT NULL THEN
    SELECT f.duration_minutes INTO STRICT minutes FROM public.member_orders o JOIN public.member_offers f ON f.id=o.offer_id
      WHERE o.id=p_order AND o.member_id=p_member AND o.status='paid' AND o.frozen_reason IS NULL
        AND (o.expires_at IS NULL OR o.expires_at >= p_start) FOR UPDATE OF o;
    IF (SELECT coalesce(sum(delta),0) FROM public.member_credit_ledger WHERE order_id=p_order) < 1 THEN
      RAISE EXCEPTION 'No available sessions';
    END IF;
  ELSIF EXISTS (SELECT 1 FROM public.member_bookings WHERE member_id=p_member AND booking_type='demo' AND status IN ('booked','completed')) THEN
    RAISE EXCEPTION 'This member already has a demo';
  END IF;
  IF EXISTS (SELECT 1 FROM public.member_bookings b WHERE b.status='booked' AND (b.teacher_id=t.id OR b.member_id=p_member)
      AND tstzrange(b.starts_at,b.starts_at+b.duration_minutes*interval '1 minute','[)') &&
        tstzrange(p_start,p_start+minutes*interval '1 minute','[)')) THEN
    RAISE EXCEPTION 'Member or teacher is already booked during this time';
  END IF;
  INSERT INTO public.member_bookings(member_id,teacher_id,order_id,client_request_id,booking_type,status,
    starts_at,duration_minutes,member_timezone,teacher_timezone,meet_url)
  VALUES (p_member,t.id,p_order,p_request::text,
    CASE WHEN p_order IS NULL THEN 'demo'::public.member_booking_type ELSE 'pack_session'::public.member_booking_type END,
    'booked',p_start,minutes,m.iana_timezone,t.iana_timezone,p_meet)
  RETURNING id INTO event_id;
  IF p_order IS NOT NULL THEN
    INSERT INTO public.member_credit_ledger(member_id,order_id,booking_id,entry_type,delta,idempotency_key,actor_profile_id)
    VALUES (p_member,p_order,event_id,'reserve',-1,'reserve:booking:' || event_id,actor);
  END IF;
  INSERT INTO public.member_audit_log(actor_profile_id,actor_role,action,target_type,target_id)
  VALUES (actor,'staff','session_confirmed','booking',event_id::text);
END $$;

CREATE FUNCTION public.member_portal_settle_session(p_booking uuid,p_outcome text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor uuid := public.member_portal_staff_actor();
  b public.member_bookings%ROWTYPE;
  next_status public.member_booking_status;
BEGIN
  next_status := CASE p_outcome WHEN 'completed' THEN 'completed'::public.member_booking_status
    WHEN 'cancelled' THEN 'cancelled_eligible'::public.member_booking_status END;
  IF next_status IS NULL THEN RAISE EXCEPTION 'Unsupported outcome'; END IF;
  SELECT * INTO STRICT b FROM public.member_bookings WHERE id=p_booking FOR UPDATE;
  IF b.status = next_status THEN RETURN; END IF;
  IF b.status <> 'booked' THEN RAISE EXCEPTION 'This session is already closed'; END IF;
  IF next_status = 'completed' AND b.starts_at + b.duration_minutes * interval '1 minute' > now() THEN
    RAISE EXCEPTION 'Future sessions cannot be marked complete';
  END IF;
  UPDATE public.member_bookings SET status=next_status,updated_at=now() WHERE id=b.id;
  IF b.order_id IS NOT NULL THEN
    INSERT INTO public.member_credit_ledger(member_id,order_id,booking_id,entry_type,delta,idempotency_key,actor_profile_id)
    VALUES(b.member_id,b.order_id,b.id,
      CASE WHEN next_status='completed' THEN 'consume'::public.credit_entry_type ELSE 'release'::public.credit_entry_type END,
      CASE WHEN next_status='completed' THEN 0 ELSE 1 END,
      'settle:booking:' || b.id,actor);
  END IF;
  INSERT INTO public.member_audit_log(actor_profile_id,actor_role,action,target_type,target_id)
  VALUES (actor,'staff','session_' || next_status::text,'booking',b.id::text);
END $$;

REVOKE ALL ON FUNCTION public.member_portal_staff_actor() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.member_portal_snapshot(),
  public.member_portal_staff_roster(), public.member_portal_staff_member(uuid),
  public.member_portal_link_member(text,text,text,uuid),
  public.member_portal_record_package(uuid,text,integer,integer,integer,text,text,timestamptz),
  public.member_portal_schedule(uuid,uuid,timestamptz,text,uuid),
  public.member_portal_settle_session(uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.member_portal_snapshot(),
  public.member_portal_staff_roster(), public.member_portal_staff_member(uuid),
  public.member_portal_link_member(text,text,text,uuid),
  public.member_portal_record_package(uuid,text,integer,integer,integer,text,text,timestamptz),
  public.member_portal_schedule(uuid,uuid,timestamptz,text,uuid),
  public.member_portal_settle_session(uuid,text) TO authenticated;
