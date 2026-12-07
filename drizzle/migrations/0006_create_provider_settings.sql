CREATE TABLE public.provider_settings (
  provider_slug TEXT PRIMARY KEY,
  logo_url TEXT,
  hidden BOOLEAN NOT NULL DEFAULT FALSE,
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT provider_settings_slug_length CHECK (char_length(provider_slug) BETWEEN 1 AND 80),
  CONSTRAINT provider_settings_logo_https CHECK (logo_url IS NULL OR logo_url ~ '^https://')
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.provider_settings TO authenticated;
GRANT ALL ON public.provider_settings TO service_role;

ALTER TABLE public.provider_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage provider settings" ON public.provider_settings
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));