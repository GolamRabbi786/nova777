CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  phone text NOT NULL DEFAULT '',
  nickname text NOT NULL DEFAULT '',
  vip_level integer NOT NULL DEFAULT 0,
  coins numeric(14,2) NOT NULL DEFAULT 1000,
  invite_code text NOT NULL DEFAULT substr(md5(random()::text), 1, 8),
  invited_by text,
  withdrawer_name text,
  facebook_id text,
  google_id text,
  whatsapp text,
  contact_email text,
  contact_phone text,
  last_checkin date,
  checkin_streak integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (nickname, withdrawer_name, facebook_id, google_id, whatsapp, contact_email, contact_phone, updated_at) ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players read own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "Players update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "Admins read all profiles" ON public.profiles FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.coin_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  kind text NOT NULL,
  amount numeric(14,2) NOT NULL,
  balance_after numeric(14,2) NOT NULL,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX coin_transactions_user_idx ON public.coin_transactions (user_id, created_at DESC);
GRANT SELECT ON public.coin_transactions TO authenticated;
GRANT ALL ON public.coin_transactions TO service_role;
ALTER TABLE public.coin_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players read own coin history" ON public.coin_transactions FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.game_plays (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  game_id bigint NOT NULL,
  title text NOT NULL,
  provider text NOT NULL DEFAULT '',
  game_type text NOT NULL DEFAULT 'slot',
  thumbnail text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX game_plays_user_idx ON public.game_plays (user_id, created_at DESC);
GRANT SELECT, INSERT ON public.game_plays TO authenticated;
GRANT ALL ON public.game_plays TO service_role;
ALTER TABLE public.game_plays ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players read own plays" ON public.game_plays FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Players add own plays" ON public.game_plays FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  game_id bigint NOT NULL,
  title text NOT NULL,
  provider text NOT NULL DEFAULT '',
  game_type text NOT NULL DEFAULT 'slot',
  thumbnail text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, game_id)
);
GRANT SELECT, INSERT, DELETE ON public.favorites TO authenticated;
GRANT ALL ON public.favorites TO service_role;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players read own favorites" ON public.favorites FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Players add own favorites" ON public.favorites FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Players remove own favorites" ON public.favorites FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- New player: create profile + welcome coins
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_phone text := coalesce(NEW.raw_user_meta_data->>'phone', split_part(NEW.email, '@', 1));
BEGIN
  INSERT INTO public.profiles (id, phone, nickname, invited_by)
  VALUES (NEW.id, v_phone, v_phone, NULLIF(NEW.raw_user_meta_data->>'invite', ''));
  INSERT INTO public.coin_transactions (user_id, kind, amount, balance_after, note)
  VALUES (NEW.id, 'welcome', 1000, 1000, 'Welcome bonus');
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Free virtual coin top-up (no real money)
CREATE OR REPLACE FUNCTION public.claim_free_coins(_amount numeric)
RETURNS numeric LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_bal numeric;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  IF _amount < 100 OR _amount > 25000 THEN RAISE EXCEPTION 'Amount must be between 100 and 25000'; END IF;
  UPDATE public.profiles SET coins = coins + round(_amount, 2), updated_at = now()
    WHERE id = auth.uid() RETURNING coins INTO v_bal;
  INSERT INTO public.coin_transactions (user_id, kind, amount, balance_after, note)
    VALUES (auth.uid(), 'topup', round(_amount, 2), v_bal, 'Free coin top-up');
  RETURN v_bal;
END;
$$;

-- Daily sign-in bonus: once per day, streak grows bonus
CREATE OR REPLACE FUNCTION public.daily_checkin()
RETURNS json LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.profiles; v_streak int; v_bonus numeric; v_bal numeric;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  SELECT * INTO p FROM public.profiles WHERE id = auth.uid() FOR UPDATE;
  IF p.last_checkin = current_date THEN RAISE EXCEPTION 'Already signed in today'; END IF;
  v_streak := CASE WHEN p.last_checkin = current_date - 1 THEN least(p.checkin_streak + 1, 7) ELSE 1 END;
  v_bonus := v_streak * 50;
  UPDATE public.profiles SET coins = coins + v_bonus, last_checkin = current_date, checkin_streak = v_streak, updated_at = now()
    WHERE id = auth.uid() RETURNING coins INTO v_bal;
  INSERT INTO public.coin_transactions (user_id, kind, amount, balance_after, note)
    VALUES (auth.uid(), 'checkin', v_bonus, v_bal, 'Daily sign-in day ' || v_streak);
  RETURN json_build_object('bonus', v_bonus, 'streak', v_streak, 'balance', v_bal);
END;
$$;

-- Promo code: each code once per player
CREATE OR REPLACE FUNCTION public.redeem_promo(_code text)
RETURNS numeric LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_amount numeric; v_bal numeric; v_code text := upper(trim(_code));
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  v_amount := CASE v_code WHEN 'WELCOME500' THEN 500 WHEN 'LUCKY777' THEN 777 ELSE NULL END;
  IF v_amount IS NULL THEN RAISE EXCEPTION 'Invalid promo code'; END IF;
  IF EXISTS (SELECT 1 FROM public.coin_transactions WHERE user_id = auth.uid() AND kind = 'promo' AND note = v_code) THEN
    RAISE EXCEPTION 'Promo code already used';
  END IF;
  UPDATE public.profiles SET coins = coins + v_amount, updated_at = now() WHERE id = auth.uid() RETURNING coins INTO v_bal;
  INSERT INTO public.coin_transactions (user_id, kind, amount, balance_after, note)
    VALUES (auth.uid(), 'promo', v_amount, v_bal, v_code);
  RETURN v_bal;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.claim_free_coins(numeric) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.daily_checkin() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.redeem_promo(text) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.claim_free_coins(numeric) TO authenticated;
GRANT EXECUTE ON FUNCTION public.daily_checkin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_promo(text) TO authenticated;