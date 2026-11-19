import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./auth";

export function useCoinHistory() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["coin-history", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("coin_transactions")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useGamePlays(sinceIso: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["game-plays", user?.id, sinceIso],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("game_plays")
        .select("*")
        .gte("created_at", sinceIso)
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function rpcErrorMessage(e: unknown): string {
  if (e && typeof e === "object" && "message" in e)
    return String((e as { message: unknown }).message);
  return "Something went wrong";
}
