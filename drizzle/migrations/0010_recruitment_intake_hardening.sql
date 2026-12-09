-- The only anonymous table read in this feature is the public job listing.
REVOKE ALL ON public.teacher_applications, public.teacher_application_attempts,
  public.teacher_application_events, public.teacher_application_notes,
  public.recruitment_staff_roles, public.recruitment_settings, public.recruitment_job_roles
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON SEQUENCE public.teacher_application_attempts_id_seq FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.recruitment_job_roles TO anon, authenticated;
GRANT SELECT ON public.recruitment_settings TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.recruitment_staff_roles TO authenticated;
GRANT SELECT, INSERT ON public.teacher_application_events, public.teacher_application_notes TO authenticated;
GRANT SELECT, DELETE ON public.teacher_applications TO authenticated;
GRANT UPDATE (status, assigned_reviewer, interview_at, verification, score_english, score_knowledge,
  score_demo, score_safety, score_professionalism, score_setup) ON public.teacher_applications TO authenticated;

CREATE INDEX teacher_application_role_email_recent_idx
  ON public.teacher_applications(role_slug, lower(btrim(email)), created_at DESC);

CREATE OR REPLACE FUNCTION public.submit_teacher_application(
  p_role_slug text, p_idempotency_key text, p_payload_hash text, p_ip_hash text,
  p_full_name text, p_email text, p_whatsapp text, p_answers jsonb, p_flags text[],
  p_attribution jsonb, p_notice_version text, p_future_consent boolean, p_reference text
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE r public.teacher_applications%ROWTYPE; st public.job_role_status; posted date; n int;
BEGIN
  SELECT * INTO r FROM public.teacher_applications WHERE idempotency_key = p_idempotency_key;
  IF FOUND THEN
    IF r.payload_hash = p_payload_hash AND r.role_slug = p_role_slug THEN
      RETURN jsonb_build_object('outcome','replay','reference', r.reference);
    END IF;
    RETURN jsonb_build_object('outcome','conflict');
  END IF;
  SELECT status, date_posted INTO st, posted FROM public.recruitment_job_roles WHERE slug = p_role_slug FOR SHARE;
  IF st IS NULL THEN RETURN jsonb_build_object('outcome','unknown_role'); END IF;
  IF st <> 'open' OR posted IS NULL OR posted > current_date OR NOT EXISTS (
    SELECT 1 FROM public.recruitment_settings WHERE id = 1 AND retention_days IS NOT NULL
      AND nullif(btrim(retention_policy), '') IS NOT NULL AND reviewers_nominated
  ) THEN RETURN jsonb_build_object('outcome','closed'); END IF;
  IF p_email IS NULL OR p_ip_hash IS NULL THEN
    RAISE EXCEPTION 'Missing required contact or rate limit fingerprint' USING ERRCODE = '22023';
  END IF;
  -- Serialize per role and normalized email before checking the rolling window.
  PERFORM pg_advisory_xact_lock(hashtextextended('careers-email:' || p_role_slug || ':' || lower(btrim(p_email)), 0));
  SELECT * INTO r FROM public.teacher_applications WHERE idempotency_key = p_idempotency_key;
  IF FOUND THEN
    IF r.payload_hash = p_payload_hash AND r.role_slug = p_role_slug THEN
      RETURN jsonb_build_object('outcome','replay','reference', r.reference);
    END IF;
    RETURN jsonb_build_object('outcome','conflict');
  END IF;
  IF EXISTS (SELECT 1 FROM public.teacher_applications
    WHERE role_slug = p_role_slug AND lower(btrim(email)) = lower(btrim(p_email))
      AND created_at > now() - interval '24 hours')
  THEN RETURN jsonb_build_object('outcome','rate_limited'); END IF;
  IF p_ip_hash IS NOT NULL THEN
    PERFORM pg_advisory_xact_lock(hashtextextended('careers-ip:' || p_ip_hash, 0));
    SELECT count(*) INTO n FROM public.teacher_application_attempts WHERE ip_hash = p_ip_hash AND created_at > now() - interval '1 hour';
    IF n >= 5 THEN RETURN jsonb_build_object('outcome','rate_limited'); END IF;
    INSERT INTO public.teacher_application_attempts (ip_hash) VALUES (p_ip_hash);
  END IF;
  INSERT INTO public.teacher_applications (reference, role_slug, idempotency_key, payload_hash, full_name, email, whatsapp,
    answers, eligibility_flags, attribution, notice_version, notice_acknowledged_at, future_vacancies_consent)
  VALUES (p_reference, p_role_slug, p_idempotency_key, p_payload_hash, p_full_name, lower(btrim(p_email)), p_whatsapp,
    p_answers, coalesce(p_flags,'{}'), coalesce(p_attribution,'{}'), p_notice_version, now(), coalesce(p_future_consent,false))
  RETURNING * INTO r;
  INSERT INTO public.teacher_application_events (application_id, actor, action, to_status) VALUES (r.id, NULL, 'submitted', 'new');
  RETURN jsonb_build_object('outcome','accepted','reference', r.reference, 'id', r.id);
EXCEPTION WHEN unique_violation THEN
  SELECT * INTO r FROM public.teacher_applications WHERE idempotency_key = p_idempotency_key;
  IF FOUND AND r.role_slug = p_role_slug AND r.payload_hash = p_payload_hash THEN RETURN jsonb_build_object('outcome','replay','reference', r.reference); END IF;
  RETURN jsonb_build_object('outcome','conflict');
END $$;
REVOKE EXECUTE ON FUNCTION public.submit_teacher_application(text,text,text,text,text,text,text,jsonb,text[],jsonb,text,boolean,text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_teacher_application(text,text,text,text,text,text,text,jsonb,text[],jsonb,text,boolean,text) TO service_role;
