import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./auth";

/** UI hint only — every admin action is re-checked on the server. */
export function useIsAdmin() {
  const { user, ready } = useAuth();
  const q = useQuery({
    queryKey: ["is-admin", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user!.id)
        .eq("role", "admin")
        .maybeSingle();
      if (error) throw error;
      return !!data;
    },
  });
  return { isAdmin: !!q.data, loading: !ready || (!!user && q.isLoading) };
}

/** Looks up phone numbers for a set of player ids (admins can read every profile). */
export function usePlayerNames(ids: string[]) {
  const unique = [...new Set(ids)].sort();
  return useQuery({
    queryKey: ["admin-player-names", unique],
    enabled: unique.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, phone, nickname")
        .in("id", unique);
      if (error) throw error;
      return new Map((data ?? []).map((p) => [p.id, p.nickname || p.phone]));
    },
  }).data;
}
