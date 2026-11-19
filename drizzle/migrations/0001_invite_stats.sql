CREATE OR REPLACE FUNCTION public.my_invite_count()
RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT count(*)::int FROM public.profiles
  WHERE invited_by = (SELECT invite_code FROM public.profiles WHERE id = auth.uid())
$$;
REVOKE EXECUTE ON FUNCTION public.my_invite_count() FROM anon, public;
GRANT EXECUTE ON FUNCTION public.my_invite_count() TO authenticated;