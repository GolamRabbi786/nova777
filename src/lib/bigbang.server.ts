// Server-only client for the BigBang game aggregator. Never import from browser code.
import type { Game, GameType, Provider } from "./game-types";

const BASE_URL = "https://api.bigbangcasino.bet/api/v1";
const CATALOG_TTL_MS = 30 * 60 * 1000;

type Envelope<T> = { success: boolean; error?: { code: number; message: string } } & T;

export class BigBangError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

function apiKey(): string {
  const key = process.env["BIGBANG_API_KEY"];
  if (!key) throw new BigBangError(500, "Game provider key is not configured");
  return key;
}

async function call<T>(
  path: string,
  init?: { method?: "GET" | "POST"; body?: unknown },
): Promise<Envelope<T>> {
  const headers: Record<string, string> = { "X-API-Key": apiKey(), Accept: "application/json" };
  if (init?.body !== undefined) headers["Content-Type"] = "application/json";
  const res = await fetch(`${BASE_URL}${path}`, {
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
    throw new BigBangError(res.status, msg);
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

let catalogCache: { at: number; games: Game[] } | null = null;
let catalogPromise: Promise<Game[]> | null = null;
let providersCache: { at: number; providers: Provider[] } | null = null;

function toType(t: string): GameType {
  return t === "live" || t === "crash" ? t : "slot";
}

async function loadCatalog(): Promise<Game[]> {
  const all: Game[] = [];
  let offset = 0;
  for (let page = 0; page < 5; page++) {
    const res = await call<{ data: RawGame[]; pagination: { total: number } }>(
      `/games?limit=5000&offset=${offset}`,
    );
    for (const g of res.data) {
      all.push({
        id: g.id,
        title: g.title,
        provider: g.provider,
        category: g.category,
        thumbnail: g.thumbnail,
        gameType: toType(g.game_type),
      });
    }
    offset += res.data.length;
    if (res.data.length === 0 || offset >= res.pagination.total) break;
  }
  return all;
}

export async function getCatalog(): Promise<Game[]> {
  if (catalogCache && Date.now() - catalogCache.at < CATALOG_TTL_MS) return catalogCache.games;
  if (!catalogPromise) {
    catalogPromise = loadCatalog()
      .then((games) => {
        catalogCache = { at: Date.now(), games };
        return games;
      })
      .finally(() => {
        catalogPromise = null;
      });
  }
  return catalogPromise;
}

export async function getProviders(): Promise<Provider[]> {
  if (providersCache && Date.now() - providersCache.at < CATALOG_TTL_MS)
    return providersCache.providers;
  const [res, games] = await Promise.all([
    call<{ data: RawCategory[] }>("/categories"),
    getCatalog(),
  ]);
  const counts = new Map<string, number>();
  for (const g of games) counts.set(g.category, (counts.get(g.category) ?? 0) + 1);
  const seen = new Set<string>();
  const providers = res.data
    .filter((c) => c.tier !== "sports" && !seen.has(c.slug) && (seen.add(c.slug), true))
    .map((c) => ({ slug: c.slug, name: c.name, logo: c.logo, games: counts.get(c.slug) ?? 0 }))
    .filter((p) => p.games > 0)
    .sort((a, b) => b.games - a.games);
  providersCache = { at: Date.now(), providers };
  return providers;
}

/** Free-play launch: virtual balance only, no real-money wallet involved. */
export async function launchDemo(
  gameId: number,
  language: string,
  returnUrl?: string,
): Promise<string> {
  const body: Record<string, unknown> = { game_id: gameId, demo: true, language };
  if (returnUrl) body["return_url"] = returnUrl;
  const res = await call<{ game_url: string }>("/games/launch", { method: "POST", body });
  return res.game_url;
}
