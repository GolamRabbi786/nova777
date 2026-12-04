import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { BUILTIN_SOURCE, filterGames, parseGameKey, type GameQuery } from "./game-types";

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
    const { getCatalog } = await import("./catalog.server");
    const all = await getCatalog();
    return filterGames(all, data);
  });

export const listProviders = createServerFn({ method: "GET" }).handler(async () => {
  const { getProviders } = await import("./catalog.server");
  return getProviders();
});

export const launchGame = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { gameId: string; language?: string }) =>
    z
      .object({ gameId: z.string().min(1).max(200), language: z.enum(["en", "bn"]).optional() })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const [{ data: profile }, { data: settings }, { data: isAdmin }] = await Promise.all([
      supabase.from("profiles").select("is_blocked").eq("id", userId).maybeSingle(),
      supabase
        .from("site_settings_public")
        .select("maintenance, maintenance_message")
        .eq("id", 1)
        .maybeSingle(),
      supabase.rpc("has_role", { _user_id: userId, _role: "admin" }),
    ]);
    if (profile?.is_blocked) throw new Error("Your account is blocked. Please contact support.");
    if (settings?.maintenance && !isAdmin) {
      throw new Error(settings.maintenance_message ?? "The site is under maintenance");
    }

    const { launchByKey } = await import("./catalog.server");
    const { GameApiError } = await import("./bigbang.server");
    try {
      const { url, game } = await launchByKey(data.gameId, data.language === "bn" ? "bn" : "en", userId);
      const parsed = parseGameKey(game.id);
      await supabase.from("game_plays").insert({
        user_id: userId,
        game_key: game.id,
        game_id: parsed?.source === BUILTIN_SOURCE ? Number(parsed.rawId) : null,
        title: game.title,
        provider: game.provider,
        game_type: game.gameType,
        thumbnail: game.thumbnail,
      });
      return { url, game };
    } catch (e) {
      if (e instanceof GameApiError) throw new Error(e.message);
      throw e;
    }
  });
