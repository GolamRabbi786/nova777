import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { filterGames, type GameQuery } from "./game-types";

const querySchema = z.object({
  section: z.enum(["hot", "new", "all"]).optional(),
  gameType: z.enum(["slot", "live", "crash"]).optional(),
  provider: z.string().max(80).optional(),
  q: z.string().max(80).optional(),
  offset: z.number().int().min(0).max(10000).optional(),
  limit: z.number().int().min(1).max(120).optional(),
});

export const listGames = createServerFn({ method: "GET" })
  .inputValidator((data: GameQuery) => querySchema.parse(data) as GameQuery)
  .handler(async ({ data }) => {
    const { getCatalog } = await import("./bigbang.server");
    const all = await getCatalog();
    return filterGames(all, data);
  });

export const listProviders = createServerFn({ method: "GET" }).handler(async () => {
  const { getProviders } = await import("./bigbang.server");
  return getProviders();
});

export const launchGame = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { gameId: number; language?: string }) =>
    z
      .object({ gameId: z.number().int().positive(), language: z.enum(["en", "bn"]).optional() })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const { getCatalog, launchDemo, BigBangError } = await import("./bigbang.server");
    const all = await getCatalog();
    const game = all.find((g) => g.id === data.gameId);
    if (!game) throw new Error("Game not found");
    try {
      const url = await launchDemo(game.id, data.language === "bn" ? "bn" : "en");
      await context.supabase.from("game_plays").insert({
        user_id: context.userId,
        game_id: game.id,
        title: game.title,
        provider: game.provider,
        game_type: game.gameType,
        thumbnail: game.thumbnail,
      });
      return { url, game };
    } catch (e) {
      if (e instanceof BigBangError) throw new Error(e.message);
      throw e;
    }
  });
