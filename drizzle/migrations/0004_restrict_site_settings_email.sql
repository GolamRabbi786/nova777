CREATE OR REPLACE VIEW public.site_settings_public
WITH (security_invoker = false)
AS
SELECT
  id,
  notice,
  whatsapp_url,
  telegram_url,
  facebook_url,
  welcome_bonus,
  checkin_base,
  topup_min,
  topup_max,
  maintenance,
  maintenance_message,
  updated_at
FROM public.site_settings
WHERE id = 1;

GRANT SELECT ON public.site_settings_public TO anon, authenticated;

DROP POLICY "Anyone reads site settings" ON public.site_settings;
REVOKE SELECT ON public.site_settings FROM anon;

CREATE POLICY "Admins read site settings"
ON public.site_settings
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));