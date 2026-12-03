CREATE TABLE public.coin_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount numeric NOT NULL CHECK (amount > 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  note text,
  admin_note text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.coin_requests TO authenticated;
GRANT ALL ON public.coin_requests TO service_role;

ALTER TABLE public.coin_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Players read own coin requests"
ON public.coin_requests
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Admins read all coin requests"
ON public.coin_requests
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE UNIQUE INDEX coin_requests_one_pending_per_user
ON public.coin_requests (user_id)
WHERE status = 'pending';

CREATE INDEX coin_requests_created_at_idx ON public.coin_requests (created_at DESC);

CREATE OR REPLACE FUNCTION public.request_virtual_coins(_amount numeric, _note text DEFAULT NULL)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  s public.site_settings;
  v_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_blocked) THEN
    RAISE EXCEPTION 'Your account is blocked';
  END IF;
  IF _amount IS NULL OR _amount <= 0 THEN RAISE EXCEPTION 'Invalid amount'; END IF;
  IF _note IS NOT NULL AND char_length(_note) > 200 THEN RAISE EXCEPTION 'Note is too long'; END IF;
  SELECT * INTO s FROM public.site_settings WHERE id = 1;
  IF _amount < s.topup_min OR _amount > s.topup_max THEN
    RAISE EXCEPTION 'Amount must be between % and %', s.topup_min, s.topup_max;
  END IF;
  IF EXISTS (SELECT 1 FROM public.coin_requests WHERE user_id = auth.uid() AND status = 'pending') THEN
    RAISE EXCEPTION 'You already have a pending request';
  END IF;
  BEGIN
    INSERT INTO public.coin_requests (user_id, amount, note)
    VALUES (auth.uid(), round(_amount, 2), nullif(trim(_note), ''))
    RETURNING id INTO v_id;
  EXCEPTION WHEN unique_violation THEN
    RAISE EXCEPTION 'You already have a pending request';
  END;
  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_review_coin_request(_request uuid, _approve boolean, _note text DEFAULT NULL)
RETURNS numeric
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r public.coin_requests%ROWTYPE;
  v_bal numeric;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;
  IF _note IS NOT NULL AND char_length(_note) > 500 THEN RAISE EXCEPTION 'Note is too long'; END IF;
  SELECT * INTO r FROM public.coin_requests WHERE id = _request FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Request not found'; END IF;
  IF r.status <> 'pending' THEN RAISE EXCEPTION 'This request has already been reviewed'; END IF;
  IF _approve THEN
    IF EXISTS (SELECT 1 FROM public.profiles WHERE id = r.user_id AND is_blocked) THEN
      RAISE EXCEPTION 'Blocked players cannot receive coins';
    END IF;
    UPDATE public.profiles
    SET coins = coins + r.amount, updated_at = now()
    WHERE id = r.user_id
    RETURNING coins INTO v_bal;
    IF v_bal IS NULL THEN RAISE EXCEPTION 'Player not found'; END IF;
    INSERT INTO public.coin_transactions (user_id, kind, amount, balance_after, note)
    VALUES (r.user_id, 'request', r.amount, v_bal, coalesce(nullif(trim(_note), ''), 'Admin-approved virtual coin request'));
  END IF;
  UPDATE public.coin_requests
  SET status = CASE WHEN _approve THEN 'approved' ELSE 'rejected' END,
      admin_note = nullif(trim(_note), ''),
      reviewed_by = auth.uid(),
      reviewed_at = now()
  WHERE id = r.id;
  RETURN v_bal;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.request_virtual_coins(numeric, text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.admin_review_coin_request(uuid, boolean, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.request_virtual_coins(numeric, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_review_coin_request(uuid, boolean, text) TO authenticated, service_role;