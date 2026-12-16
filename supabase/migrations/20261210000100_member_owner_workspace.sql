CREATE TABLE public.member_teacher_training (
  teacher_id uuid PRIMARY KEY REFERENCES public.member_profiles(id) ON DELETE CASCADE,
  orientation boolean NOT NULL DEFAULT false,
  online_setup boolean NOT NULL DEFAULT false,
  practice_class boolean NOT NULL DEFAULT false
);

ALTER TABLE public.member_teacher_training ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.member_teacher_training FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.member_portal_owner_actor()
RETURNS uuid LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor uuid := public.member_portal_staff_actor();
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.member_profiles WHERE id = actor AND role = 'admin') THEN
    RAISE EXCEPTION 'Owner access required' USING ERRCODE = '42501';
  END IF;
  RETURN actor;
END $$;

CREATE FUNCTION public.member_portal_owner_directory(p_search text, p_offset integer, p_teacher uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM public.member_portal_owner_actor();
  IF p_search IS NULL OR length(p_search) > 100 OR p_offset IS NULL OR p_offset < 0 THEN
    RAISE EXCEPTION 'Invalid directory filter';
  END IF;

  RETURN (
    WITH members AS (
      SELECT p.id, p.full_name AS name, p.member_code AS code, p.iana_timezone AS timezone,
        t.full_name AS teacher, u.email
      FROM public.member_profiles p JOIN auth.users u ON u.id = p.auth_user_id AND u.deleted_at IS NULL
        LEFT JOIN public.member_profiles t ON t.id = p.assigned_teacher_id
      WHERE p.role = 'member' AND p.auth_user_id IS NOT NULL
        AND (p_teacher IS NULL OR p.assigned_teacher_id = p_teacher)
        AND (strpos(lower(p.full_name), lower(btrim(p_search))) > 0
          OR strpos(lower(p.member_code), lower(btrim(p_search))) > 0
          OR strpos(lower(u.email), lower(btrim(p_search))) > 0
          OR p_search = '')
    ), page AS (
      SELECT * FROM members ORDER BY name, id LIMIT 25 OFFSET p_offset
    ), teachers AS (
      SELECT t.id, t.full_name AS name, t.iana_timezone AS timezone,
        (SELECT count(*) FROM public.member_profiles p WHERE p.assigned_teacher_id = t.id
          AND p.role = 'member' AND p.auth_user_id IS NOT NULL) AS members,
        jsonb_build_object('orientation', coalesce(c.orientation, false), 'online_setup', coalesce(c.online_setup, false),
          'practice_class', coalesce(c.practice_class, false)) AS training
      FROM public.member_profiles t LEFT JOIN public.member_teacher_training c ON c.teacher_id = t.id
      WHERE t.role = 'teacher' AND t.auth_user_id IS NOT NULL
    ), upcoming AS (
      SELECT b.id, b.starts_at AS "startsAt", b.duration_minutes AS duration, b.status,
        b.booking_type AS kind, t.full_name AS teacher, m.full_name AS participant, m.id AS "memberId"
      FROM public.member_bookings b JOIN public.member_profiles m ON m.id=b.member_id
        LEFT JOIN public.member_profiles t ON t.id=b.teacher_id
      WHERE b.status = 'booked' AND b.starts_at >= now() AND b.starts_at < now() + interval '7 days'
      ORDER BY b.starts_at, b.id LIMIT 25
    )
    SELECT jsonb_build_object(
      'members', coalesce((SELECT jsonb_agg(to_jsonb(page) ORDER BY name, id) FROM page), '[]'::jsonb),
      'matching', (SELECT count(*) FROM members),
      'memberCount', (SELECT count(*) FROM public.member_profiles WHERE role='member' AND EXISTS (SELECT 1 FROM auth.users u WHERE u.id=auth_user_id AND u.deleted_at IS NULL)),
      'teachers', coalesce((SELECT jsonb_agg(to_jsonb(teachers) ORDER BY name, id) FROM teachers), '[]'::jsonb),
      'upcoming', coalesce((SELECT jsonb_agg(to_jsonb(upcoming) ORDER BY "startsAt", id) FROM upcoming), '[]'::jsonb),
      'upcomingCount', (SELECT count(*) FROM public.member_bookings WHERE status = 'booked'
        AND starts_at >= now() AND starts_at < now() + interval '7 days')
    )
  );
END $$;

CREATE FUNCTION public.member_portal_owner_training(p_teacher uuid, p_step text, p_done boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor uuid := public.member_portal_owner_actor();
  old_status boolean;
BEGIN
  IF p_step IS NULL OR p_step NOT IN ('orientation', 'online_setup', 'practice_class') OR p_done IS NULL THEN
    RAISE EXCEPTION 'Invalid training step';
  END IF;
  PERFORM 1 FROM public.member_profiles WHERE id=p_teacher AND role='teacher' AND auth_user_id IS NOT NULL FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Active teacher required'; END IF;

  INSERT INTO public.member_teacher_training(teacher_id) VALUES (p_teacher) ON CONFLICT DO NOTHING;
  SELECT CASE p_step WHEN 'orientation' THEN orientation WHEN 'online_setup' THEN online_setup ELSE practice_class END
    INTO old_status FROM public.member_teacher_training WHERE teacher_id=p_teacher;
  IF old_status = p_done THEN RETURN; END IF;
  UPDATE public.member_teacher_training
  SET orientation = CASE WHEN p_step='orientation' THEN p_done ELSE orientation END,
      online_setup = CASE WHEN p_step='online_setup' THEN p_done ELSE online_setup END,
      practice_class = CASE WHEN p_step='practice_class' THEN p_done ELSE practice_class END
  WHERE teacher_id=p_teacher;
  INSERT INTO public.member_audit_log(actor_profile_id, actor_role, action, target_type, target_id, details)
  VALUES (actor,'admin','teacher_training_updated','teacher',p_teacher::text,
    jsonb_build_object('step',p_step,'complete',p_done));
END $$;

REVOKE ALL ON FUNCTION public.member_portal_owner_actor() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.member_portal_owner_directory(text,integer,uuid),
  public.member_portal_owner_training(uuid,text,boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.member_portal_owner_directory(text,integer,uuid),
  public.member_portal_owner_training(uuid,text,boolean) TO authenticated;
