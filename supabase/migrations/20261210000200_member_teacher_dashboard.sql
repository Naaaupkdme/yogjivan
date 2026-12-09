CREATE FUNCTION public.member_portal_teacher_training()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT jsonb_build_object(
    'orientation', coalesce(training.orientation, false),
    'online_setup', coalesce(training.online_setup, false),
    'practice_class', coalesce(training.practice_class, false)
  )
  FROM public.member_profiles AS teacher
  LEFT JOIN public.member_teacher_training AS training ON training.teacher_id = teacher.id
  WHERE teacher.role = 'teacher' AND teacher.auth_user_id = auth.uid();
$$;

REVOKE ALL ON FUNCTION public.member_portal_teacher_training() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.member_portal_teacher_training() TO authenticated;
