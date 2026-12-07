CREATE TYPE public.recruitment_role AS ENUM ('reviewer','manager');
CREATE TYPE public.job_role_status AS ENUM ('open','paused','closed');
CREATE TYPE public.application_status AS ENUM ('new','under_review','shortlisted','interview','demo','verification','selected','on_hold','not_selected','withdrawn');

CREATE TABLE public.recruitment_staff_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.recruitment_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT, INSERT, DELETE ON public.recruitment_staff_roles TO authenticated;
GRANT ALL ON public.recruitment_staff_roles TO service_role;
ALTER TABLE public.recruitment_staff_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_recruitment_role(_user_id uuid, _role public.recruitment_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.recruitment_staff_roles
    WHERE user_id = _user_id AND (role = _role OR role = 'manager'))
    AND (_user_id = auth.uid() OR auth.role() = 'service_role')
$$;
REVOKE EXECUTE ON FUNCTION public.has_recruitment_role(uuid, public.recruitment_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_recruitment_role(uuid, public.recruitment_role) TO authenticated, service_role;

CREATE POLICY "own or manager reads staff roles" ON public.recruitment_staff_roles FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_recruitment_role(auth.uid(), 'manager'));
CREATE POLICY "manager grants staff roles" ON public.recruitment_staff_roles FOR INSERT TO authenticated
  WITH CHECK (public.has_recruitment_role(auth.uid(), 'manager'));
CREATE POLICY "manager revokes staff roles" ON public.recruitment_staff_roles FOR DELETE TO authenticated
  USING (public.has_recruitment_role(auth.uid(), 'manager'));

CREATE TABLE public.recruitment_job_roles (
  slug text PRIMARY KEY CHECK (slug ~ '^[a-z0-9-]{3,60}$'),
  title text NOT NULL,
  status public.job_role_status NOT NULL DEFAULT 'closed',
  openings int NOT NULL DEFAULT 10 CHECK (openings BETWEEN 1 AND 100),
  date_posted date,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.recruitment_job_roles TO anon, authenticated;
GRANT UPDATE ON public.recruitment_job_roles TO authenticated;
GRANT ALL ON public.recruitment_job_roles TO service_role;
ALTER TABLE public.recruitment_job_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public reads role status" ON public.recruitment_job_roles FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "manager updates role status" ON public.recruitment_job_roles FOR UPDATE TO authenticated
  USING (public.has_recruitment_role(auth.uid(), 'manager')) WITH CHECK (public.has_recruitment_role(auth.uid(), 'manager'));
INSERT INTO public.recruitment_job_roles (slug, title, status, openings) VALUES ('online-yoga-teacher','Online Yoga Teacher','closed',10);

CREATE TABLE public.recruitment_settings (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  retention_policy text CHECK (char_length(retention_policy) <= 1000),
  retention_days int CHECK (retention_days BETWEEN 30 AND 3650),
  reviewers_nominated boolean NOT NULL DEFAULT false,
  receipt_email_enabled boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.recruitment_settings TO authenticated;
GRANT ALL ON public.recruitment_settings TO service_role;
ALTER TABLE public.recruitment_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "reviewers read settings" ON public.recruitment_settings FOR SELECT TO authenticated USING (public.has_recruitment_role(auth.uid(), 'reviewer'));
CREATE POLICY "manager updates settings" ON public.recruitment_settings FOR UPDATE TO authenticated
  USING (public.has_recruitment_role(auth.uid(), 'manager')) WITH CHECK (public.has_recruitment_role(auth.uid(), 'manager'));
INSERT INTO public.recruitment_settings (id) VALUES (1);

CREATE TABLE public.teacher_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  role_slug text NOT NULL REFERENCES public.recruitment_job_roles(slug),
  idempotency_key text NOT NULL UNIQUE CHECK (char_length(idempotency_key) BETWEEN 16 AND 100),
  payload_hash text NOT NULL,
  full_name text NOT NULL CHECK (char_length(full_name) BETWEEN 2 AND 120),
  email text NOT NULL CHECK (char_length(email) <= 200),
  whatsapp text NOT NULL CHECK (char_length(whatsapp) <= 20),
  answers jsonb NOT NULL,
  eligibility_flags text[] NOT NULL DEFAULT '{}',
  attribution jsonb NOT NULL DEFAULT '{}',
  notice_version text NOT NULL,
  notice_acknowledged_at timestamptz NOT NULL,
  future_vacancies_consent boolean NOT NULL DEFAULT false,
  status public.application_status NOT NULL DEFAULT 'new',
  assigned_reviewer uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  interview_at timestamptz,
  verification jsonb NOT NULL DEFAULT '{}',
  score_english smallint CHECK (score_english BETWEEN 0 AND 25),
  score_knowledge smallint CHECK (score_knowledge BETWEEN 0 AND 25),
  score_demo smallint CHECK (score_demo BETWEEN 0 AND 20),
  score_safety smallint CHECK (score_safety BETWEEN 0 AND 15),
  score_professionalism smallint CHECK (score_professionalism BETWEEN 0 AND 10),
  score_setup smallint CHECK (score_setup BETWEEN 0 AND 5),
  receipt_status text NOT NULL DEFAULT 'not_configured' CHECK (receipt_status IN ('not_configured','pending','sent','failed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX teacher_applications_status_idx ON public.teacher_applications (status, created_at DESC);
GRANT SELECT, DELETE ON public.teacher_applications TO authenticated;
GRANT UPDATE (status, assigned_reviewer, interview_at, verification, score_english, score_knowledge,
  score_demo, score_safety, score_professionalism, score_setup) ON public.teacher_applications TO authenticated;
GRANT ALL ON public.teacher_applications TO service_role;
ALTER TABLE public.teacher_applications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "reviewers read applications" ON public.teacher_applications FOR SELECT TO authenticated USING (public.has_recruitment_role(auth.uid(), 'reviewer'));
CREATE POLICY "reviewers update review fields" ON public.teacher_applications FOR UPDATE TO authenticated
  USING (public.has_recruitment_role(auth.uid(), 'reviewer')) WITH CHECK (public.has_recruitment_role(auth.uid(), 'reviewer'));
CREATE POLICY "managers delete applications" ON public.teacher_applications FOR DELETE TO authenticated USING (public.has_recruitment_role(auth.uid(), 'manager'));

-- Applicant answers are immutable for reviewers: only review columns may change.
CREATE OR REPLACE FUNCTION public.teacher_application_guard() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.reference <> OLD.reference OR NEW.role_slug <> OLD.role_slug OR NEW.idempotency_key <> OLD.idempotency_key
     OR NEW.payload_hash <> OLD.payload_hash OR NEW.full_name <> OLD.full_name OR NEW.email <> OLD.email
     OR NEW.whatsapp <> OLD.whatsapp OR NEW.answers <> OLD.answers OR NEW.attribution <> OLD.attribution
     OR NEW.notice_version <> OLD.notice_version OR NEW.notice_acknowledged_at <> OLD.notice_acknowledged_at
     OR NEW.future_vacancies_consent <> OLD.future_vacancies_consent OR NEW.created_at <> OLD.created_at
     OR NEW.eligibility_flags <> OLD.eligibility_flags THEN
    RAISE EXCEPTION 'applicant fields are read-only';
  END IF;
  IF NEW.assigned_reviewer IS DISTINCT FROM OLD.assigned_reviewer THEN
    IF NOT public.has_recruitment_role(auth.uid(), 'manager') THEN
      RAISE EXCEPTION 'Only a recruitment manager can assign reviewers';
    END IF;
    IF NEW.assigned_reviewer IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM public.recruitment_staff_roles WHERE user_id = NEW.assigned_reviewer
    ) THEN
      RAISE EXCEPTION 'Assignee has no recruitment access';
    END IF;
  END IF;
  NEW.updated_at := now();
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.teacher_application_events (application_id, actor, action, from_status, to_status)
    VALUES (NEW.id, auth.uid(), 'status_changed', OLD.status, NEW.status);
  END IF;
  RETURN NEW;
END $$;

CREATE TABLE public.teacher_application_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL REFERENCES public.teacher_applications(id) ON DELETE CASCADE,
  actor uuid,
  action text NOT NULL CHECK (action ~ '^[a-z_]{3,40}$'),
  from_status public.application_status,
  to_status public.application_status,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.teacher_application_events TO authenticated;
GRANT ALL ON public.teacher_application_events TO service_role;
ALTER TABLE public.teacher_application_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "reviewers read events" ON public.teacher_application_events FOR SELECT TO authenticated USING (public.has_recruitment_role(auth.uid(), 'reviewer'));
CREATE POLICY "reviewers log own actions" ON public.teacher_application_events FOR INSERT TO authenticated
  WITH CHECK (actor = auth.uid() AND public.has_recruitment_role(auth.uid(), 'reviewer'));

CREATE TRIGGER teacher_application_guard BEFORE UPDATE ON public.teacher_applications FOR EACH ROW EXECUTE FUNCTION public.teacher_application_guard();

CREATE TABLE public.teacher_application_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL REFERENCES public.teacher_applications(id) ON DELETE CASCADE,
  author uuid NOT NULL DEFAULT auth.uid(),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.teacher_application_notes TO authenticated;
GRANT ALL ON public.teacher_application_notes TO service_role;
ALTER TABLE public.teacher_application_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "reviewers read notes" ON public.teacher_application_notes FOR SELECT TO authenticated USING (public.has_recruitment_role(auth.uid(), 'reviewer'));
CREATE POLICY "reviewers add own notes" ON public.teacher_application_notes FOR INSERT TO authenticated
  WITH CHECK (author = auth.uid() AND public.has_recruitment_role(auth.uid(), 'reviewer'));

CREATE TABLE public.teacher_application_attempts (
  id bigserial PRIMARY KEY,
  ip_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX teacher_application_attempts_idx ON public.teacher_application_attempts (ip_hash, created_at DESC);
GRANT ALL ON public.teacher_application_attempts TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.teacher_application_attempts_id_seq TO service_role;
ALTER TABLE public.teacher_application_attempts ENABLE ROW LEVEL SECURITY;

-- Single trusted submission path (service role only).
CREATE OR REPLACE FUNCTION public.submit_teacher_application(
  p_role_slug text, p_idempotency_key text, p_payload_hash text, p_ip_hash text,
  p_full_name text, p_email text, p_whatsapp text, p_answers jsonb, p_flags text[],
  p_attribution jsonb, p_notice_version text, p_future_consent boolean, p_reference text
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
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
  IF p_ip_hash IS NOT NULL THEN
    PERFORM pg_advisory_xact_lock(hashtextextended(p_ip_hash, 0));
    SELECT count(*) INTO n FROM public.teacher_application_attempts WHERE ip_hash = p_ip_hash AND created_at > now() - interval '1 hour';
    IF n >= 5 THEN RETURN jsonb_build_object('outcome','rate_limited'); END IF;
    INSERT INTO public.teacher_application_attempts (ip_hash) VALUES (p_ip_hash);
  END IF;
  INSERT INTO public.teacher_applications (reference, role_slug, idempotency_key, payload_hash, full_name, email, whatsapp,
    answers, eligibility_flags, attribution, notice_version, notice_acknowledged_at, future_vacancies_consent)
  VALUES (p_reference, p_role_slug, p_idempotency_key, p_payload_hash, p_full_name, p_email, p_whatsapp,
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
REVOKE EXECUTE ON FUNCTION public.teacher_application_guard() FROM public, anon, authenticated;

-- Keep the public role and its intake prerequisites consistent in one transaction.
REVOKE UPDATE ON public.recruitment_job_roles, public.recruitment_settings FROM authenticated;
CREATE OR REPLACE FUNCTION public.configure_teacher_recruitment(p_status public.job_role_status,
  p_date date, p_policy text, p_days integer, p_nominated boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_recruitment_role(auth.uid(), 'manager') THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501'; END IF;
  IF p_status = 'open' AND (p_date IS NULL OR p_date > current_date OR p_days IS NULL
      OR nullif(btrim(p_policy), '') IS NULL OR NOT p_nominated) THEN
    RAISE EXCEPTION 'Opening requires a publication date, retention policy and nominated reviewers';
  END IF;
  -- Match the submission lock order.
  UPDATE public.recruitment_job_roles SET status = p_status, date_posted = p_date, updated_at = now() WHERE slug = 'online-yoga-teacher';
  UPDATE public.recruitment_settings SET retention_policy = p_policy, retention_days = p_days,
    reviewers_nominated = p_nominated, updated_at = now() WHERE id = 1;
END $$;
REVOKE EXECUTE ON FUNCTION public.configure_teacher_recruitment(public.job_role_status,date,text,integer,boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.configure_teacher_recruitment(public.job_role_status,date,text,integer,boolean) TO authenticated;
