import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./auth";
import type { Game, GameType } from "./game-types";

export function useFavorites() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const key = ["favorites", user?.id] as const;

  const query = useQuery({
    queryKey: key,
    enabled: !!user,
    queryFn: async (): Promise<Game[]> => {
      const { data, error } = await supabase
        .from("favorites")
        .select("game_id,game_key,title,provider,game_type,thumbnail")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((f) => ({
        id: f.game_key ?? String(f.game_id),
        title: f.title,
        provider: f.provider,
        category: f.provider,
        thumbnail: f.thumbnail,
        gameType: (f.game_type as GameType) ?? "slot",
      }));
    },
  });

  const list = query.data ?? [];
  const ids = new Set(list.map((g) => g.id));

  const mutation = useMutation({
    mutationFn: async (game: Game) => {
      if (!user) throw new Error("Please log in");
      if (ids.has(game.id)) {
        const { error } = await supabase.from("favorites").delete().eq("game_key", game.id);
        if (error) throw error;
        return false;
      }
      const { error } = await supabase.from("favorites").insert({
        user_id: user.id,
        game_key: game.id,
        game_id: /^\d+$/.test(game.id) ? Number(game.id) : null,
        title: game.title,
        provider: game.category,
        game_type: game.gameType,
        thumbnail: game.thumbnail,
      });
      if (error) throw error;
      return true;
    },
    onSuccess: (added) => {
      toast.success(added ? "Added to favourites" : "Removed from favourites");
      qc.invalidateQueries({ queryKey: key });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not update favourites"),
  });

  return {
    favorites: list,
    isFavorite: (id: string) => ids.has(id),
    toggle: (g: Game) => mutation.mutate(g),
  };
}
