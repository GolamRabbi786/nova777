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
      const { data, error } = await supabase.from("site_settings").select("*").eq("id", 1).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  return data ?? DEFAULT_SETTINGS;
}
