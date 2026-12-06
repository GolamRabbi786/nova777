import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./auth";

export function useCoinHistory(sinceIso?: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["coin-history", user?.id, sinceIso],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return [];
      const rows: import("@/integrations/supabase/types").Tables<"coin_transactions">[] = [];
      for (let offset = 0; ; offset += 500) {
        let query = supabase
          .from("coin_transactions")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .order("id")
          .range(offset, offset + 499);
        if (sinceIso) query = query.gte("created_at", sinceIso);
        const { data, error } = await query;
        if (error) throw error;
        rows.push(...(data ?? []));
        if (!data || data.length < 500) return rows;
      }
    },
  });
}

export function useGamePlays(sinceIso: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["game-plays", user?.id, sinceIso],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return [];
      const rows: import("@/integrations/supabase/types").Tables<"game_plays">[] = [];
      for (let offset = 0; ; offset += 500) {
        const { data, error } = await supabase
          .from("game_plays")
          .select("*")
          .eq("user_id", user.id)
          .gte("created_at", sinceIso)
          .order("created_at", { ascending: false })
          .order("id")
          .range(offset, offset + 499);
        if (error) throw error;
        rows.push(...(data ?? []));
        if (!data || data.length < 500) return rows;
      }
    },
  });
}

export function rpcErrorMessage(e: unknown): string {
  if (e && typeof e === "object" && "message" in e)
    return String((e as { message: unknown }).message);
  return "Something went wrong";
}
