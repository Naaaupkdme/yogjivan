CREATE TABLE public.member_session_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES public.member_profiles(id) ON DELETE RESTRICT,
  teacher_id uuid NOT NULL REFERENCES public.member_profiles(id) ON DELETE RESTRICT,
  starts_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','withdrawn','declined')),
  created_at timestamptz NOT NULL DEFAULT now(),
  booking_id uuid UNIQUE REFERENCES public.member_bookings(id) ON DELETE RESTRICT
);
CREATE UNIQUE INDEX member_session_request_active_time ON public.member_session_requests (member_id, starts_at)
  WHERE status='pending';
CREATE INDEX member_session_requests_teacher ON public.member_session_requests (teacher_id, status, starts_at);
ALTER TABLE public.member_session_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.member_session_requests FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.member_portal_request_session(p_starts timestamptz)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  profile public.member_profiles%ROWTYPE;
  request_id uuid;
BEGIN
  SELECT * INTO profile FROM public.member_profiles WHERE auth_user_id=auth.uid() AND role='member' FOR UPDATE;
  IF NOT FOUND OR profile.assigned_teacher_id IS NULL THEN
    RAISE EXCEPTION 'Member and assigned teacher required' USING ERRCODE='42501';
  END IF;
  PERFORM 1 FROM public.member_profiles WHERE id=profile.assigned_teacher_id AND role='teacher' AND auth_user_id IS NOT NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'Assigned teacher unavailable' USING ERRCODE='22023'; END IF;
  IF p_starts IS NULL OR p_starts < now() + interval '24 hours' OR p_starts > now() + interval '60 days' THEN
    RAISE EXCEPTION 'Request a session between 24 hours and 60 days ahead' USING ERRCODE='22023';
  END IF;
  SELECT id INTO request_id FROM public.member_session_requests
    WHERE member_id=profile.id AND starts_at=p_starts AND status='pending';
  IF FOUND THEN RETURN request_id; END IF;
  IF (SELECT count(*) FROM public.member_session_requests WHERE member_id=profile.id AND status='pending' AND starts_at>now()) >= 3
    OR (SELECT count(*) FROM public.member_session_requests WHERE member_id=profile.id AND created_at>now()-interval '1 hour') >= 5 THEN
    RAISE EXCEPTION 'Too many outstanding booking requests' USING ERRCODE='22023';
  END IF;
  INSERT INTO public.member_session_requests(member_id,teacher_id,starts_at)
    VALUES(profile.id,profile.assigned_teacher_id,p_starts) RETURNING id INTO request_id;
  INSERT INTO public.member_audit_log(actor_profile_id, actor_role, action, target_type, target_id)
    VALUES(profile.id,'member','session_requested','request',request_id::text);
  RETURN request_id;
END $$;

CREATE FUNCTION public.member_portal_requests()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE profile public.member_profiles%ROWTYPE;
BEGIN
  SELECT * INTO profile FROM public.member_profiles WHERE auth_user_id=auth.uid();
  IF NOT FOUND THEN RETURN '[]'::jsonb; END IF;
  IF profile.role IN ('staff','admin') THEN PERFORM public.member_portal_staff_actor(); END IF;
  IF profile.role='teacher' AND auth.jwt()->>'aal' IS DISTINCT FROM 'aal2' THEN
    RAISE EXCEPTION 'Teacher access with MFA required' USING ERRCODE='42501';
  END IF;
  RETURN coalesce((
    SELECT jsonb_agg(to_jsonb(r) ORDER BY r."startsAt",r.id) FROM (
      SELECT q.id,q.starts_at AS "startsAt",q.status,
        CASE WHEN profile.role IN ('staff','admin') THEN q.member_id END AS "memberId",
        CASE WHEN profile.role <> 'member' THEN m.full_name END AS member,
        t.full_name AS teacher
      FROM public.member_session_requests q
      JOIN public.member_profiles m ON m.id=q.member_id JOIN public.member_profiles t ON t.id=q.teacher_id
      WHERE q.starts_at>now() AND (
        (profile.role='member' AND q.member_id=profile.id) OR
        (profile.role='teacher' AND q.teacher_id=profile.id AND q.teacher_id=m.assigned_teacher_id AND q.status='pending') OR
        (profile.role IN ('staff','admin') AND q.status='pending')
      )
      ORDER BY q.starts_at,q.id LIMIT 100
    ) r
  ),'[]'::jsonb);
END $$;

CREATE FUNCTION public.member_portal_manage_request(p_request uuid,p_action text,p_order uuid,p_meet text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor public.member_profiles%ROWTYPE;
  r public.member_session_requests%ROWTYPE;
  assigned uuid;
  booking uuid;
BEGIN
  SELECT * INTO actor FROM public.member_profiles WHERE auth_user_id=auth.uid();
  IF NOT FOUND OR p_action IS NULL OR p_action NOT IN ('withdraw','decline','confirm') THEN
    RAISE EXCEPTION 'Request access denied' USING ERRCODE='42501';
  END IF;
  IF p_action<>'withdraw' THEN PERFORM public.member_portal_staff_actor(); END IF;
  SELECT * INTO r FROM public.member_session_requests
    WHERE id=p_request AND (p_action<>'withdraw' OR (actor.role='member' AND member_id=actor.id)) FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Request access denied' USING ERRCODE='42501'; END IF;
  IF (p_action='withdraw' AND r.status='withdrawn') OR (p_action='decline' AND r.status='declined') THEN RETURN; END IF;
  IF p_action='confirm' AND r.status='confirmed' THEN
    PERFORM public.member_portal_schedule(r.member_id,p_order,r.starts_at,p_meet,r.id);
    RETURN;
  END IF;
  IF r.status<>'pending' OR r.starts_at<=now() THEN RAISE EXCEPTION 'Request is no longer pending'; END IF;
  IF p_action='confirm' THEN
    SELECT assigned_teacher_id INTO assigned FROM public.member_profiles WHERE id=r.member_id FOR UPDATE;
    IF assigned IS DISTINCT FROM r.teacher_id THEN RAISE EXCEPTION 'Teacher assignment has changed'; END IF;
    PERFORM public.member_portal_schedule(r.member_id,p_order,r.starts_at,p_meet,r.id);
    SELECT id INTO STRICT booking FROM public.member_bookings WHERE member_id=r.member_id AND client_request_id=r.id::text;
  END IF;
  UPDATE public.member_session_requests
    SET status=CASE p_action WHEN 'withdraw' THEN 'withdrawn' WHEN 'decline' THEN 'declined' ELSE 'confirmed' END,
      booking_id=booking WHERE id=r.id;
  INSERT INTO public.member_audit_log(actor_profile_id,actor_role,action,target_type,target_id)
    VALUES(actor.id,actor.role::text,'request_'||p_action,'request',r.id::text);
END $$;

CREATE FUNCTION public.member_portal_cancel_own_booking(p_booking uuid, p_accept_late boolean)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor public.member_profiles%ROWTYPE;
  b public.member_bookings%ROWTYPE;
  next_status public.member_booking_status;
  credit_returned integer;
BEGIN
  SELECT * INTO actor FROM public.member_profiles WHERE auth_user_id=auth.uid() AND role IN ('member','teacher');
  IF NOT FOUND OR (actor.role='teacher' AND auth.jwt()->>'aal' IS DISTINCT FROM 'aal2') THEN
    RAISE EXCEPTION 'Booking access denied' USING ERRCODE='42501';
  END IF;
  SELECT * INTO b FROM public.member_bookings WHERE id=p_booking AND
    ((actor.role='member' AND member_id=actor.id) OR (actor.role='teacher' AND teacher_id=actor.id)) FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Booking access denied' USING ERRCODE='42501'; END IF;
  IF b.status IN ('cancelled_eligible','cancelled_late','teacher_cancelled') THEN RETURN b.status::text; END IF;
  IF b.status<>'booked' OR b.starts_at<=now() THEN RAISE EXCEPTION 'Booking is no longer eligible for self-service cancellation'; END IF;

  next_status := CASE
    WHEN actor.role='teacher' THEN 'teacher_cancelled'::public.member_booking_status
    WHEN now() <= b.created_at + interval '2 hours' OR b.order_id IS NULL THEN 'cancelled_eligible'::public.member_booking_status
    ELSE 'cancelled_late'::public.member_booking_status END;
  IF next_status='cancelled_late' AND p_accept_late IS DISTINCT FROM true THEN
    RETURN 'late_confirmation_required';
  END IF;
  credit_returned := CASE WHEN next_status='cancelled_late' THEN 0 ELSE 1 END;
  UPDATE public.member_bookings SET status=next_status,updated_at=now() WHERE id=b.id;
  IF b.order_id IS NOT NULL THEN
    INSERT INTO public.member_credit_ledger(member_id,order_id,booking_id,entry_type,delta,idempotency_key,actor_profile_id)
    VALUES(b.member_id,b.order_id,b.id,
      CASE WHEN credit_returned=0 THEN 'consume'::public.credit_entry_type ELSE 'release'::public.credit_entry_type END,
      credit_returned,'settle:booking:'||b.id,actor.id);
  END IF;
  INSERT INTO public.member_audit_log(actor_profile_id,actor_role,action,target_type,target_id)
    VALUES(actor.id,actor.role::text,'session_'||next_status::text,'booking',b.id::text);
  RETURN next_status::text;
END $$;

CREATE SEQUENCE public.member_portal_teacher_code_seq START WITH 10000;
REVOKE ALL ON SEQUENCE public.member_portal_teacher_code_seq FROM PUBLIC, anon, authenticated;
CREATE FUNCTION public.member_portal_owner_provision_teacher(p_email text,p_name text,p_timezone text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor uuid := public.member_portal_owner_actor();
  account uuid;
  existing public.member_profiles%ROWTYPE;
  new_teacher uuid;
  teacher_code text;
BEGIN
  IF p_name IS NULL OR length(btrim(p_name)) NOT BETWEEN 1 AND 120
    OR NOT EXISTS (SELECT 1 FROM pg_catalog.pg_timezone_names WHERE name=p_timezone) THEN
    RAISE EXCEPTION 'Invalid teacher name or time zone';
  END IF;
  -- First-time access is granted only to a verified Auth identity. Parallel attempts serialize on it.
  SELECT id INTO STRICT account FROM auth.users WHERE lower(email)=lower(btrim(p_email))
    AND email_confirmed_at IS NOT NULL AND deleted_at IS NULL FOR UPDATE;
  SELECT * INTO existing FROM public.member_profiles WHERE auth_user_id=account;
  IF FOUND THEN
    IF existing.role<>'teacher' THEN RAISE EXCEPTION 'This login already has a different role'; END IF;
    RETURN existing.member_code;
  END IF;
  INSERT INTO public.member_profiles(auth_user_id,member_code,full_name,iana_timezone,role)
    VALUES(account,'YJ-T-'||nextval('public.member_portal_teacher_code_seq'::regclass),btrim(p_name),p_timezone,'teacher')
    RETURNING id,member_code INTO new_teacher,teacher_code;
  INSERT INTO public.member_audit_log(actor_profile_id,actor_role,action,target_type,target_id)
    VALUES(actor,'admin','teacher_provisioned','teacher',new_teacher::text);
  RETURN teacher_code;
END $$;

REVOKE ALL ON FUNCTION public.member_portal_request_session(timestamptz),public.member_portal_requests(),
  public.member_portal_manage_request(uuid,text,uuid,text),public.member_portal_cancel_own_booking(uuid,boolean),
  public.member_portal_owner_provision_teacher(text,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.member_portal_request_session(timestamptz),public.member_portal_requests(),
  public.member_portal_manage_request(uuid,text,uuid,text),public.member_portal_cancel_own_booking(uuid,boolean),
  public.member_portal_owner_provision_teacher(text,text,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.member_portal_snapshot()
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
          b.created_at + interval '2 hours' AS "freeCancelUntil",
          b.starts_at > now() AND b.status='booked' AS "canCancel",
          CASE WHEN profile.role = 'teacher' THEN m.full_name END AS participant,
          CASE WHEN b.status = 'booked' AND now() BETWEEN b.starts_at - interval '24 hours'
            AND b.starts_at + (b.duration_minutes + 30) * interval '1 minute'
            AND b.meet_url ~ '^https://meet\.google\.com/[a-z]{3}-[a-z]{4}-[a-z]{3}$'
            THEN b.meet_url END AS "meetUrl"
        FROM public.member_bookings b JOIN public.member_profiles m ON m.id = b.member_id
          LEFT JOIN public.member_profiles p ON p.id = b.teacher_id
        WHERE (profile.role = 'member' AND b.member_id = profile.id)
          OR (profile.role = 'teacher' AND b.teacher_id = profile.id AND auth.jwt()->>'aal' = 'aal2')
        ORDER BY (b.status = 'booked' AND b.starts_at >= now() - interval '1 day') DESC, b.starts_at DESC, b.id
        LIMIT 80
      ) s
    )
  );
END $$;


CREATE OR REPLACE FUNCTION public.member_portal_teacher_training()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT jsonb_build_object(
    'orientation', coalesce(training.orientation, false),
    'online_setup', coalesce(training.online_setup, false),
    'practice_class', coalesce(training.practice_class, false)
  )
  FROM public.member_profiles AS teacher
  LEFT JOIN public.member_teacher_training AS training ON training.teacher_id = teacher.id
  WHERE teacher.role = 'teacher' AND teacher.auth_user_id = auth.uid() AND auth.jwt()->>'aal' = 'aal2';
$$;

CREATE INDEX member_booking_self_cancellations_recent ON public.member_audit_log(created_at DESC)
  WHERE actor_role IN ('member','teacher') AND action IN ('session_cancelled_eligible','session_cancelled_late','session_teacher_cancelled');

CREATE FUNCTION public.member_portal_recent_cancellations()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM public.member_portal_staff_actor();
  RETURN coalesce((
    SELECT jsonb_agg(to_jsonb(c) ORDER BY c."recordedAt" DESC) FROM (
      SELECT b.id, b.starts_at AS "startsAt", b.status, a.created_at AS "recordedAt",
        m.full_name AS member, t.full_name AS teacher
      FROM public.member_audit_log a JOIN public.member_bookings b ON b.id::text=a.target_id
      JOIN public.member_profiles m ON m.id=b.member_id LEFT JOIN public.member_profiles t ON t.id=b.teacher_id
      WHERE a.actor_role IN ('member','teacher')
        AND a.action IN ('session_cancelled_eligible','session_cancelled_late','session_teacher_cancelled')
        AND a.created_at > now() - interval '7 days'
      ORDER BY a.created_at DESC LIMIT 25
    ) c
  ),'[]'::jsonb);
END $$;
REVOKE ALL ON FUNCTION public.member_portal_recent_cancellations() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.member_portal_recent_cancellations() TO authenticated;
