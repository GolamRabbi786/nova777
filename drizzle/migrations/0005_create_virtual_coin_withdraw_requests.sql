CREATE TABLE public.coin_withdraw_requests (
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

GRANT SELECT ON public.coin_withdraw_requests TO authenticated;
GRANT ALL ON public.coin_withdraw_requests TO service_role;

ALTER TABLE public.coin_withdraw_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Players read own coin withdraw requests"
ON public.coin_withdraw_requests
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Admins read all coin withdraw requests"
ON public.coin_withdraw_requests
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE UNIQUE INDEX coin_withdraw_requests_one_pending_per_user
ON public.coin_withdraw_requests (user_id)
WHERE status = 'pending';

CREATE INDEX coin_withdraw_requests_created_at_idx
ON public.coin_withdraw_requests (created_at DESC);

CREATE OR REPLACE FUNCTION public.request_virtual_coin_withdrawal(_amount numeric, _note text DEFAULT NULL)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  p public.profiles%ROWTYPE;
  v_amount numeric := round(_amount, 2);
  v_balance numeric;
  v_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  IF _amount IS NULL OR v_amount <= 0 THEN RAISE EXCEPTION 'Invalid amount'; END IF;
  IF _note IS NOT NULL AND char_length(_note) > 200 THEN RAISE EXCEPTION 'Note is too long'; END IF;

  SELECT * INTO p FROM public.profiles WHERE id = auth.uid() FOR UPDATE;
  IF p.id IS NULL THEN RAISE EXCEPTION 'Player not found'; END IF;
  IF p.is_blocked THEN RAISE EXCEPTION 'Your account is blocked'; END IF;
  IF EXISTS (
    SELECT 1 FROM public.coin_withdraw_requests
    WHERE user_id = auth.uid() AND status = 'pending'
  ) THEN
    RAISE EXCEPTION 'You already have a pending withdrawal request';
  END IF;
  IF v_amount > p.coins THEN RAISE EXCEPTION 'Insufficient virtual coin balance'; END IF;

  UPDATE public.profiles
  SET coins = coins - v_amount, updated_at = now()
  WHERE id = auth.uid()
  RETURNING coins INTO v_balance;

  BEGIN
    INSERT INTO public.coin_withdraw_requests (user_id, amount, note)
    VALUES (auth.uid(), v_amount, nullif(trim(_note), ''))
    RETURNING id INTO v_id;
  EXCEPTION WHEN unique_violation THEN
    RAISE EXCEPTION 'You already have a pending withdrawal request';
  END;

  INSERT INTO public.coin_transactions (user_id, kind, amount, balance_after, note)
  VALUES (
    auth.uid(),
    'withdraw_request',
    -v_amount,
    v_balance,
    'Virtual coins held for withdrawal request ' || v_id::text
  );

  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_review_coin_withdraw_request(_request uuid, _approve boolean, _note text DEFAULT NULL)
RETURNS numeric
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r public.coin_withdraw_requests%ROWTYPE;
  v_balance numeric;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;
  IF _approve IS NULL THEN RAISE EXCEPTION 'Approval decision is required'; END IF;
  IF _note IS NOT NULL AND char_length(_note) > 500 THEN RAISE EXCEPTION 'Note is too long'; END IF;

  SELECT * INTO r FROM public.coin_withdraw_requests WHERE id = _request FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Withdrawal request not found'; END IF;
  IF r.status <> 'pending' THEN RAISE EXCEPTION 'This request has already been reviewed'; END IF;

  IF NOT _approve THEN
    SELECT coins INTO v_balance FROM public.profiles WHERE id = r.user_id FOR UPDATE;
    IF v_balance IS NULL THEN RAISE EXCEPTION 'Player not found'; END IF;
    UPDATE public.profiles
    SET coins = coins + r.amount, updated_at = now()
    WHERE id = r.user_id
    RETURNING coins INTO v_balance;
    INSERT INTO public.coin_transactions (user_id, kind, amount, balance_after, note)
    VALUES (
      r.user_id,
      'withdraw_refund',
      r.amount,
      v_balance,
      coalesce(nullif(trim(_note), ''), 'Rejected virtual coin withdrawal; held coins refunded')
    );
  ELSE
    SELECT coins INTO v_balance FROM public.profiles WHERE id = r.user_id;
    IF v_balance IS NULL THEN RAISE EXCEPTION 'Player not found'; END IF;
  END IF;

  UPDATE public.coin_withdraw_requests
  SET status = CASE WHEN _approve THEN 'approved' ELSE 'rejected' END,
      admin_note = nullif(trim(_note), ''),
      reviewed_by = auth.uid(),
      reviewed_at = now()
  WHERE id = r.id;

  RETURN v_balance;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.request_virtual_coin_withdrawal(numeric, text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.admin_review_coin_withdraw_request(uuid, boolean, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.request_virtual_coin_withdrawal(numeric, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_review_coin_withdraw_request(uuid, boolean, text) TO authenticated, service_role;