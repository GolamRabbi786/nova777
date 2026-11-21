-- Provider-scoped game keys (additive; old numeric game_id kept for the live app)
ALTER TABLE public.favorites ADD COLUMN game_key text;
ALTER TABLE public.game_plays ADD COLUMN game_key text;
UPDATE public.favorites SET game_key = game_id::text WHERE game_key IS NULL;
UPDATE public.game_plays SET game_key = game_id::text WHERE game_key IS NULL;
ALTER TABLE public.favorites ALTER COLUMN game_id DROP NOT NULL;
ALTER TABLE public.game_plays ALTER COLUMN game_id DROP NOT NULL;
COMMENT ON COLUMN public.favorites.game_id IS 'DEPRECATED: replaced by game_key';
COMMENT ON COLUMN public.game_plays.game_id IS 'DEPRECATED: replaced by game_key';
CREATE UNIQUE INDEX favorites_user_game_key_idx ON public.favorites (user_id, game_key);

CREATE OR REPLACE FUNCTION public.fill_game_key()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.game_key IS NULL OR NEW.game_key = '' THEN NEW.game_key := NEW.game_id::text; END IF;
  IF NEW.game_key IS NULL THEN RAISE EXCEPTION 'game_key is required'; END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER favorites_fill_game_key BEFORE INSERT ON public.favorites FOR EACH ROW EXECUTE FUNCTION public.fill_game_key();
CREATE TRIGGER game_plays_fill_game_key BEFORE INSERT ON public.game_plays FOR EACH ROW EXECUTE FUNCTION public.fill_game_key();

-- Player moderation fields
ALTER TABLE public.profiles ADD COLUMN is_blocked boolean NOT NULL DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN admin_note text;

-- Site settings (single row)
CREATE TABLE public.site_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  notice text NOT NULL DEFAULT 'Welcome! Claim free virtual coins every day and enjoy 3,800+ games.',
  whatsapp_url text,
  telegram_url text,
  facebook_url text,
  support_email text,
  welcome_bonus numeric(14,2) NOT NULL DEFAULT 1000,
  checkin_base numeric(14,2) NOT NULL DEFAULT 50,
  topup_min numeric(14,2) NOT NULL DEFAULT 100,
  topup_max numeric(14,2) NOT NULL DEFAULT 25000,
  maintenance boolean NOT NULL DEFAULT false,
  maintenance_message text NOT NULL DEFAULT 'We are improving the site. Please check back soon.',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.site_settings TO anon, authenticated;
GRANT UPDATE ON public.site_settings TO authenticated;
GRANT ALL ON public.site_settings TO service_role;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads site settings" ON public.site_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins update site settings" ON public.site_settings FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
INSERT INTO public.site_settings (id) VALUES (1);

-- Promo codes
CREATE TABLE public.promo_codes (
  code text PRIMARY KEY CHECK (code = upper(code) AND length(code) BETWEEN 3 AND 32),
  amount numeric(14,2) NOT NULL CHECK (amount > 0 AND amount <= 1000000),
  active boolean NOT NULL DEFAULT true,
  max_uses integer CHECK (max_uses IS NULL OR max_uses > 0),
  uses integer NOT NULL DEFAULT 0,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.promo_codes TO authenticated;
GRANT ALL ON public.promo_codes TO service_role;
ALTER TABLE public.promo_codes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage promo codes" ON public.promo_codes FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
INSERT INTO public.promo_codes (code, amount) VALUES ('WELCOME500', 500), ('LUCKY777', 777);

-- Game API connections
CREATE TABLE public.game_apis (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9][a-z0-9-]{1,30}$'),
  name text NOT NULL,
  kind text NOT NULL DEFAULT 'custom' CHECK (kind IN ('bigbang', 'custom')),
  enabled boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  base_url text NOT NULL DEFAULT '',
  auth_type text NOT NULL DEFAULT 'header' CHECK (auth_type IN ('none', 'header', 'bearer', 'query')),
  auth_name text NOT NULL DEFAULT 'X-API-Key',
  api_key text,
  has_key boolean GENERATED ALWAYS AS (api_key IS NOT NULL AND api_key <> '') STORED,
  extra_headers jsonb NOT NULL DEFAULT '{}'::jsonb,
  list_method text NOT NULL DEFAULT 'GET' CHECK (list_method IN ('GET', 'POST')),
  list_path text NOT NULL DEFAULT '/games',
  list_body jsonb,
  list_items_path text NOT NULL DEFAULT 'data',
  field_id text NOT NULL DEFAULT 'id',
  field_title text NOT NULL DEFAULT 'name',
  field_thumbnail text NOT NULL DEFAULT 'thumbnail',
  field_provider text NOT NULL DEFAULT 'provider',
  field_type text NOT NULL DEFAULT 'type',
  launch_method text NOT NULL DEFAULT 'POST' CHECK (launch_method IN ('GET', 'POST')),
  launch_path text NOT NULL DEFAULT '/games/launch',
  launch_body jsonb,
  launch_url_path text NOT NULL DEFAULT 'url',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT (id, slug, name, kind, enabled, sort_order, base_url, auth_type, auth_name, has_key, extra_headers,
  list_method, list_path, list_body, list_items_path, field_id, field_title, field_thumbnail, field_provider, field_type,
  launch_method, launch_path, launch_body, launch_url_path, notes, created_at, updated_at) ON public.game_apis TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.game_apis TO authenticated;
GRANT ALL ON public.game_apis TO service_role;
ALTER TABLE public.game_apis ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage game apis" ON public.game_apis FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
INSERT INTO public.game_apis (slug, name, kind, base_url, auth_type, auth_name, notes)
VALUES ('bigbang', 'BigBang', 'bigbang', 'https://api.bigbangcasino.bet/api/v1', 'header', 'X-API-Key',
  'Built-in BigBang connection. Leave the key empty to use the saved BIGBANG_API_KEY.');

-- Per-game controls
CREATE TABLE public.game_settings (
  game_key text PRIMARY KEY,
  title text NOT NULL DEFAULT '',
  hidden boolean NOT NULL DEFAULT false,
  featured boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.game_settings TO authenticated;
GRANT ALL ON public.game_settings TO service_role;
ALTER TABLE public.game_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage game settings" ON public.game_settings FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Admin read access to activity
CREATE POLICY "Admins read all coin history" ON public.coin_transactions FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins read all plays" ON public.game_plays FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins read all roles" ON public.user_roles FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- New player uses the configured welcome bonus
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_phone text := coalesce(NEW.raw_user_meta_data->>'phone', split_part(NEW.email, '@', 1));
  v_bonus numeric := coalesce((SELECT welcome_bonus FROM public.site_settings WHERE id = 1), 1000);
BEGIN
  INSERT INTO public.profiles (id, phone, nickname, invited_by, coins)
  VALUES (NEW.id, v_phone, v_phone, NULLIF(NEW.raw_user_meta_data->>'invite', ''), v_bonus);
  INSERT INTO public.coin_transactions (user_id, kind, amount, balance_after, note)
  VALUES (NEW.id, 'welcome', v_bonus, v_bonus, 'Welcome bonus');
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.claim_free_coins(_amount numeric)
RETURNS numeric LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_bal numeric; s public.site_settings;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_blocked) THEN RAISE EXCEPTION 'Your account is blocked'; END IF;
  SELECT * INTO s FROM public.site_settings WHERE id = 1;
  IF _amount < s.topup_min OR _amount > s.topup_max THEN
    RAISE EXCEPTION 'Amount must be between % and %', s.topup_min, s.topup_max;
  END IF;
  UPDATE public.profiles SET coins = coins + round(_amount, 2), updated_at = now()
    WHERE id = auth.uid() RETURNING coins INTO v_bal;
  INSERT INTO public.coin_transactions (user_id, kind, amount, balance_after, note)
    VALUES (auth.uid(), 'topup', round(_amount, 2), v_bal, 'Free coin top-up');
  RETURN v_bal;
END;
$$;

CREATE OR REPLACE FUNCTION public.daily_checkin()
RETURNS json LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.profiles; v_streak int; v_bonus numeric; v_bal numeric;
  v_base numeric := coalesce((SELECT checkin_base FROM public.site_settings WHERE id = 1), 50);
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  SELECT * INTO p FROM public.profiles WHERE id = auth.uid() FOR UPDATE;
  IF p.is_blocked THEN RAISE EXCEPTION 'Your account is blocked'; END IF;
  IF p.last_checkin = current_date THEN RAISE EXCEPTION 'Already signed in today'; END IF;
  v_streak := CASE WHEN p.last_checkin = current_date - 1 THEN least(p.checkin_streak + 1, 7) ELSE 1 END;
  v_bonus := v_streak * v_base;
  UPDATE public.profiles SET coins = coins + v_bonus, last_checkin = current_date, checkin_streak = v_streak, updated_at = now()
    WHERE id = auth.uid() RETURNING coins INTO v_bal;
  INSERT INTO public.coin_transactions (user_id, kind, amount, balance_after, note)
    VALUES (auth.uid(), 'checkin', v_bonus, v_bal, 'Daily sign-in day ' || v_streak);
  RETURN json_build_object('bonus', v_bonus, 'streak', v_streak, 'balance', v_bal);
END;
$$;

CREATE OR REPLACE FUNCTION public.redeem_promo(_code text)
RETURNS numeric LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE pc public.promo_codes; v_bal numeric; v_code text := upper(trim(_code));
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_blocked) THEN RAISE EXCEPTION 'Your account is blocked'; END IF;
  SELECT * INTO pc FROM public.promo_codes WHERE code = v_code FOR UPDATE;
  IF pc.code IS NULL OR NOT pc.active THEN RAISE EXCEPTION 'Invalid promo code'; END IF;
  IF pc.expires_at IS NOT NULL AND pc.expires_at < now() THEN RAISE EXCEPTION 'This promo code has expired'; END IF;
  IF pc.max_uses IS NOT NULL AND pc.uses >= pc.max_uses THEN RAISE EXCEPTION 'This promo code is fully used'; END IF;
  IF EXISTS (SELECT 1 FROM public.coin_transactions WHERE user_id = auth.uid() AND kind = 'promo' AND note = v_code) THEN
    RAISE EXCEPTION 'Promo code already used';
  END IF;
  UPDATE public.promo_codes SET uses = uses + 1 WHERE code = v_code;
  UPDATE public.profiles SET coins = coins + pc.amount, updated_at = now() WHERE id = auth.uid() RETURNING coins INTO v_bal;
  INSERT INTO public.coin_transactions (user_id, kind, amount, balance_after, note)
    VALUES (auth.uid(), 'promo', pc.amount, v_bal, v_code);
  RETURN v_bal;
END;
$$;

-- Admin tools
CREATE OR REPLACE FUNCTION public.admin_adjust_coins(_user uuid, _amount numeric, _note text)
RETURNS numeric LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_bal numeric;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;
  IF _amount = 0 OR abs(_amount) > 100000000 THEN RAISE EXCEPTION 'Invalid amount'; END IF;
  UPDATE public.profiles SET coins = greatest(coins + round(_amount, 2), 0), updated_at = now()
    WHERE id = _user RETURNING coins INTO v_bal;
  IF v_bal IS NULL THEN RAISE EXCEPTION 'Player not found'; END IF;
  INSERT INTO public.coin_transactions (user_id, kind, amount, balance_after, note)
    VALUES (_user, 'admin', round(_amount, 2), v_bal, coalesce(nullif(trim(_note), ''), 'Admin adjustment'));
  RETURN v_bal;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_update_player(_user uuid, _vip integer, _blocked boolean, _note text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;
  IF _vip < 0 OR _vip > 10 THEN RAISE EXCEPTION 'VIP level must be 0 to 10'; END IF;
  IF _user = auth.uid() AND _blocked THEN RAISE EXCEPTION 'You cannot block yourself'; END IF;
  UPDATE public.profiles SET vip_level = _vip, is_blocked = _blocked, admin_note = nullif(trim(_note), ''), updated_at = now()
    WHERE id = _user;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_set_admin(_user uuid, _make_admin boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;
  IF _user = auth.uid() AND NOT _make_admin THEN RAISE EXCEPTION 'You cannot remove your own admin access'; END IF;
  IF _make_admin THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (_user, 'admin') ON CONFLICT DO NOTHING;
  ELSE
    DELETE FROM public.user_roles WHERE user_id = _user AND role = 'admin';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_stats()
RETURNS json LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;
  RETURN json_build_object(
    'players', (SELECT count(*) FROM public.profiles),
    'players_today', (SELECT count(*) FROM public.profiles WHERE created_at >= current_date),
    'blocked', (SELECT count(*) FROM public.profiles WHERE is_blocked),
    'coins_total', (SELECT coalesce(sum(coins), 0) FROM public.profiles),
    'plays_total', (SELECT count(*) FROM public.game_plays),
    'plays_today', (SELECT count(*) FROM public.game_plays WHERE created_at >= current_date),
    'coins_given_today', (SELECT coalesce(sum(amount), 0) FROM public.coin_transactions WHERE created_at >= current_date AND amount > 0),
    'top_games', (SELECT coalesce(json_agg(t), '[]'::json) FROM (
      SELECT title, provider, count(*) AS plays FROM public.game_plays
      WHERE created_at >= now() - interval '7 days' GROUP BY title, provider ORDER BY count(*) DESC LIMIT 8) t),
    'daily', (SELECT coalesce(json_agg(d ORDER BY d.day), '[]'::json) FROM (
      SELECT gs::date AS day,
        (SELECT count(*) FROM public.profiles WHERE created_at::date = gs::date) AS signups,
        (SELECT count(*) FROM public.game_plays WHERE created_at::date = gs::date) AS plays
      FROM generate_series(current_date - 6, current_date, interval '1 day') gs) d)
  );
END;
$$;

-- Server-only lookup used when setting up the admin login
CREATE OR REPLACE FUNCTION public.admin_user_id_by_email(_email text)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM auth.users WHERE lower(email) = lower(_email) LIMIT 1
$$;

REVOKE EXECUTE ON FUNCTION public.admin_adjust_coins(uuid, numeric, text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.admin_update_player(uuid, integer, boolean, text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.admin_set_admin(uuid, boolean) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.admin_stats() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.admin_user_id_by_email(text) FROM anon, authenticated, public;
GRANT EXECUTE ON FUNCTION public.admin_adjust_coins(uuid, numeric, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_player(uuid, integer, boolean, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_admin(uuid, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_stats() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_user_id_by_email(text) TO service_role;
REVOKE EXECUTE ON FUNCTION public.claim_free_coins(numeric) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.daily_checkin() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.redeem_promo(text) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.claim_free_coins(numeric) TO authenticated;
GRANT EXECUTE ON FUNCTION public.daily_checkin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_promo(text) TO authenticated;