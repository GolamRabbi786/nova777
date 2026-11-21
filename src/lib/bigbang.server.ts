// Server-only client for the BigBang game aggregator. Never import from browser code.
import { makeGameKey, toGameType, type Game, type Provider } from "./game-types";

export const BIGBANG_DEFAULT_URL = "https://api.bigbangcasino.bet/api/v1";

export type BigBangConfig = { slug: string; baseUrl: string; apiKey: string };

type Envelope<T> = { success: boolean; error?: { code: number; message: string } } & T;

export class GameApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
/** Kept for older imports. */
export const BigBangError = GameApiError;

/** Falls back to the saved BIGBANG_API_KEY secret when the admin left the key empty. */
export function bigBangKey(stored: string | null | undefined): string {
  const key = stored?.trim() || process.env["BIGBANG_API_KEY"];
  if (!key) throw new GameApiError(500, "BigBang API key is not configured");
  return key;
}

async function call<T>(
  cfg: BigBangConfig,
  path: string,
  init?: { method?: "GET" | "POST"; body?: unknown },
): Promise<Envelope<T>> {
  const headers: Record<string, string> = { "X-API-Key": cfg.apiKey, Accept: "application/json" };
  if (init?.body !== undefined) headers["Content-Type"] = "application/json";
  const base = (cfg.baseUrl || BIGBANG_DEFAULT_URL).replace(/\/+$/, "");
  const res = await fetch(`${base}${path}`, {
    method: init?.method ?? "GET",
    headers,
    ...(init?.body === undefined ? {} : { body: JSON.stringify(init.body) }),
  });
  const text = await res.text();
  let json: Envelope<T> | null = null;
  try {
    json = JSON.parse(text) as Envelope<T>;
  } catch {
    json = null;
  }
  if (!res.ok || !json || json.success === false) {
    const msg = json?.error?.message ?? `Game provider error (${res.status})`;
    console.error(`BigBang ${path} failed [${res.status}]: ${text.slice(0, 300)}`);
    throw new GameApiError(res.status, msg);
  }
  return json;
}

type RawGame = {
  id: number;
  title: string;
  name: string;
  provider: string;
  category: string;
  thumbnail: string | null;
  game_type: string;
};
type RawCategory = { slug: string; name: string; tier: string; logo: string | null };

export async function loadBigBangCatalog(cfg: BigBangConfig): Promise<Game[]> {
  const all: Game[] = [];
  let offset = 0;
  for (let page = 0; page < 5; page++) {
    const res = await call<{ data: RawGame[]; pagination: { total: number } }>(
      cfg,
      `/games?limit=5000&offset=${offset}`,
    );
    for (const g of res.data) {
      all.push({
        id: makeGameKey(cfg.slug, g.id),
        title: g.title,
        provider: g.provider,
        category: g.category,
        thumbnail: g.thumbnail,
        gameType: toGameType(g.game_type),
        source: cfg.slug,
        seq: g.id,
      });
    }
    offset += res.data.length;
    if (res.data.length === 0 || offset >= res.pagination.total) break;
  }
  return all;
}

export async function loadBigBangProviders(cfg: BigBangConfig, games: Game[]): Promise<Provider[]> {
  const res = await call<{ data: RawCategory[] }>(cfg, "/categories");
  const counts = new Map<string, number>();
  for (const g of games) counts.set(g.category, (counts.get(g.category) ?? 0) + 1);
  const seen = new Set<string>();
  return res.data
    .filter((c) => c.tier !== "sports" && !seen.has(c.slug) && (seen.add(c.slug), true))
    .map((c) => ({ slug: c.slug, name: c.name, logo: c.logo, games: counts.get(c.slug) ?? 0 }))
    .filter((p) => p.games > 0);
}

/** Free-play launch: virtual balance only, no real-money wallet involved. */
export async function launchBigBangDemo(
  cfg: BigBangConfig,
  rawId: string,
  language: string,
): Promise<string> {
  const gameId = Number(rawId);
  if (!Number.isInteger(gameId) || gameId <= 0) throw new GameApiError(400, "Game not found");
  const res = await call<{ game_url: string }>(cfg, "/games/launch", {
    method: "POST",
    body: { game_id: gameId, demo: true, language },
  });
  return res.game_url;
}
