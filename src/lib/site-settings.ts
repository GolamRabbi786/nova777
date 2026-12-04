import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type SiteSettings = Tables<"site_settings">;

export const DEFAULT_SETTINGS: SiteSettings = {
  id: 1,
  notice: "Welcome! Claim free virtual coins every day and enjoy 3,800+ games.",
  whatsapp_url: null,
  telegram_url: null,
  facebook_url: null,
  support_email: null,
  welcome_bonus: 1000,
  checkin_base: 50,
  topup_min: 100,
  topup_max: 25000,
  maintenance: false,
  maintenance_message: "We are improving the site. Please check back soon.",
  updated_at: "",
};

export const siteSettingsKey = ["site-settings"] as const;

export function useSiteSettings(): SiteSettings {
  const { data } = useQuery({
    queryKey: siteSettingsKey,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("site_settings_public")
        .select("*")
        .eq("id", 1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  if (!data) return DEFAULT_SETTINGS;
  return {
    id: data.id ?? DEFAULT_SETTINGS.id,
    notice: data.notice ?? DEFAULT_SETTINGS.notice,
    whatsapp_url: data.whatsapp_url,
    telegram_url: data.telegram_url,
    facebook_url: data.facebook_url,
    support_email: null,
    welcome_bonus: data.welcome_bonus ?? DEFAULT_SETTINGS.welcome_bonus,
    checkin_base: data.checkin_base ?? DEFAULT_SETTINGS.checkin_base,
    topup_min: data.topup_min ?? DEFAULT_SETTINGS.topup_min,
    topup_max: data.topup_max ?? DEFAULT_SETTINGS.topup_max,
    maintenance: data.maintenance ?? DEFAULT_SETTINGS.maintenance,
    maintenance_message: data.maintenance_message ?? DEFAULT_SETTINGS.maintenance_message,
    updated_at: data.updated_at ?? DEFAULT_SETTINGS.updated_at,
  };
}
