// Server-only: merges games from every enabled game API configured in the admin panel.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Tables } from "@/integrations/supabase/types";
import {
  BIGBANG_DEFAULT_URL,
  GameApiError,
  bigBangKey,
  launchBigBangDemo,
  loadBigBangCatalog,
  loadBigBangProviders,
} from "./bigbang.server";
import { authParts, fillTemplate, getPath, joinUrl } from "./custom-api";
import { BUILTIN_SOURCE, parseGameKey, toGameType, type Game, type Provider } from "./game-types";
import { applyProviderSettings, isProviderHidden, type ProviderSetting } from "./provider-settings";

export type ApiRow = Tables<"game_apis">;
type GameFlag = { hidden: boolean; featured: boolean };

const CONFIG_TTL_MS = 60 * 1000;
const CATALOG_TTL_MS = 30 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 20 * 1000;

let configCache: {
  at: number;
  apis: ApiRow[];
  flags: Map<string, GameFlag>;
  providerSettings: Map<string, ProviderSetting>;
} | null = null;
const catalogCache = new Map<string, { stamp: string; at: number; games: Game[]; providers: Provider[] }>();
const inflight = new Map<string, Promise<{ games: Game[]; providers: Provider[] }>>();

const FALLBACK_BIGBANG = {
  id: "fallback",
  slug: BUILTIN_SOURCE,
  name: "BigBang",
  kind: "bigbang",
  enabled: true,
  sort_order: 0,
  base_url: BIGBANG_DEFAULT_URL,
  api_key: null,
  updated_at: "fallback",
} as unknown as ApiRow;

export function clearCatalogCaches() {
  configCache = null;
  catalogCache.clear();
}

async function loadConfig() {
  if (configCache && Date.now() - configCache.at < CONFIG_TTL_MS) return configCache;
  const [apis, flags, providers] = await Promise.all([
    supabaseAdmin.from("game_apis").select("*").order("sort_order").order("created_at"),
    supabaseAdmin.from("game_settings").select("game_key, hidden, featured"),
    supabaseAdmin.from("provider_settings").select("provider_slug, logo_url, hidden, featured, sort_order"),
  ]);
  if (apis.error) {
    console.error("Could not load game APIs, using BigBang only:", apis.error.message);
    return {
      at: Date.now(),
      apis: [FALLBACK_BIGBANG],
      flags: new Map<string, GameFlag>(),
      providerSettings: new Map<string, ProviderSetting>(),
    };
  }
  const map = new Map<string, GameFlag>();
  for (const f of flags.data ?? []) map.set(f.game_key, { hidden: f.hidden, featured: f.featured });
  const providerSettings = new Map<string, ProviderSetting>();
  if (providers.error) console.error("Could not load provider settings:", providers.error.message);
  for (const p of providers.data ?? []) {
    providerSettings.set(p.provider_slug, {
      logo_url: p.logo_url,
      hidden: p.hidden,
      featured: p.featured,
      sort_order: p.sort_order,
    });
  }
  configCache = { at: Date.now(), apis: apis.data, flags: map, providerSettings };
  return configCache;
}

/** One HTTP call to a custom API using the admin's saved settings. */
async function customRequest(
  row: ApiRow,
  method: string,
  path: string,
  body: unknown,
  vars: Record<string, string>,
): Promise<unknown> {
  if (!/^https?:\/\//i.test(row.base_url)) throw new GameApiError(400, "API address must start with https://");
  const auth = authParts({ auth_type: row.auth_type, auth_name: row.auth_name, apiKey: row.api_key ?? "" });
  const headers: Record<string, string> = { Accept: "application/json" };
  const extra = row.extra_headers && typeof row.extra_headers === "object" ? row.extra_headers : {};
  for (const [k, v] of Object.entries(extra as Record<string, unknown>)) {
    if (typeof v === "string" || typeof v === "number") headers[k] = fillTemplate(String(v), vars);
  }
  Object.assign(headers, auth.headers);
  const url = joinUrl(row.base_url, fillTemplate(path, vars), auth.query);
  const init: RequestInit = { method, headers, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) };
  if (method === "POST") {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(fillTemplate(body ?? {}, vars));
  }
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch (e) {
    throw new GameApiError(502, `Could not reach ${row.name}: ${e instanceof Error ? e.message : "network error"}`);
  }
  const text = await res.text();
  let json: unknown = text;
  try {
    json = JSON.parse(text);
  } catch {
    /* plain text response */
  }
  if (!res.ok) {
    const msg =
      (getPath(json, "error.message") as string | undefined) ??
      (getPath(json, "message") as string | undefined) ??
      (getPath(json, "error") as string | undefined);
    console.error(`${row.name} ${path} failed [${res.status}]: ${text.slice(0, 300)}`);
    throw new GameApiError(res.status, typeof msg === "string" ? msg : `${row.name} error (${res.status})`);
  }
  return json;
}

/** Empty field name = "not provided", never the whole item. */
const field = (item: unknown, path: string) => (path.trim() ? getPath(item, path) : undefined);

function mapCustomGames(row: ApiRow, data: unknown): Game[] {
  const items = getPath(data, row.list_items_path);
  if (!Array.isArray(items))
    throw new GameApiError(422, `No game list found at "${row.list_items_path || "(top level)"}" in the response`);
  const games: Game[] = [];
  items.forEach((item, i) => {
    const rawId = field(item, row.field_id);
    const title = field(item, row.field_title);
    if ((typeof rawId !== "string" && typeof rawId !== "number") || rawId === "" || typeof title !== "string" || !title) return;
    const thumb = field(item, row.field_thumbnail);
    const rawProvider = field(item, row.field_provider);
    const provider =
      typeof rawProvider === "string" || typeof rawProvider === "number" ? String(rawProvider) || row.name : row.name;
    const idStr = String(rawId);
    games.push({
      id: `${row.slug}:${idStr}`,
      title,
      provider,
      category: provider,
      thumbnail: typeof thumb === "string" && thumb ? thumb : null,
      gameType: toGameType(field(item, row.field_type)),
      source: row.slug,
      seq: /^\d+$/.test(idStr) ? Number(idStr) : items.length - i,
    });
  });
  return games;
}

function providersFrom(games: Game[]): Provider[] {
  const counts = new Map<string, number>();
  for (const g of games) counts.set(g.category, (counts.get(g.category) ?? 0) + 1);
  return [...counts].map(([name, n]) => ({ slug: name, name, logo: null, games: n }));
}

async function fetchApiCatalog(row: ApiRow): Promise<{ games: Game[]; providers: Provider[] }> {
  if (row.kind === "bigbang") {
    const cfg = { slug: row.slug, baseUrl: row.base_url, apiKey: bigBangKey(row.api_key) };
    const games = await loadBigBangCatalog(cfg);
    const providers = await loadBigBangProviders(cfg, games).catch(() => providersFrom(games));
    return { games, providers };
  }
  const data = await customRequest(row, row.list_method, row.list_path, row.list_body, {});
  const games = mapCustomGames(row, data);
  return { games, providers: providersFrom(games) };
}

async function apiCatalog(row: ApiRow) {
  const stamp = `${row.id}:${row.updated_at}`;
  const hit = catalogCache.get(row.slug);
  if (hit && hit.stamp === stamp && Date.now() - hit.at < CATALOG_TTL_MS) return hit;
  const key = `${row.slug}|${stamp}`;
  let p = inflight.get(key);
  if (!p) {
    p = fetchApiCatalog(row)
      .then((r) => {
        catalogCache.set(row.slug, { stamp, at: Date.now(), ...r });
        return r;
      })
      .finally(() => inflight.delete(key));
    inflight.set(key, p);
  }
  return p;
}

async function enabledCatalogs() {
  const cfg = await loadConfig();
  const rows = cfg.apis.filter((a) => a.enabled);
  const results = await Promise.allSettled(rows.map(apiCatalog));
  results.forEach((r, i) => {
    if (r.status === "rejected") console.error(`Game API ${rows[i]!.slug} failed:`, r.reason);
  });
  return { cfg, rows, results };
}

export async function getCatalog(opts: { includeHidden?: boolean } = {}): Promise<Game[]> {
  const { cfg, results } = await enabledCatalogs();
  const out: Game[] = [];
  for (const r of results) {
    if (r.status !== "fulfilled") continue;
    for (const g of r.value.games) {
      const f = cfg.flags.get(g.id);
      if (!opts.includeHidden && (f?.hidden || isProviderHidden(cfg.providerSettings, g.category))) continue;
      out.push(f ? { ...g, hidden: f.hidden, featured: f.featured } : g);
    }
  }
  return out;
}

export async function getProviders(opts: { includeHidden?: boolean } = {}): Promise<Provider[]> {
  const { cfg, results } = await enabledCatalogs();
  const providers: Provider[] = [];
  for (const r of results) {
    if (r.status === "fulfilled") providers.push(...r.value.providers);
  }
  return applyProviderSettings(providers, cfg.providerSettings, opts.includeHidden);
}

export async function launchByKey(
  key: string,
  language: string,
  userId: string,
): Promise<{ url: string; game: Game }> {
  const parsed = parseGameKey(key);
  if (!parsed) throw new GameApiError(404, "Game not found");
  const cfg = await loadConfig();
  const row = cfg.apis.find((a) => a.slug === parsed.source);
  if (!row || !row.enabled) throw new GameApiError(404, "This game is not available right now");
  if (cfg.flags.get(key)?.hidden) throw new GameApiError(404, "This game is not available right now");
  const { games } = await apiCatalog(row);
  const game = games.find((g) => g.id === key);
  if (!game) throw new GameApiError(404, "Game not found");
  if (isProviderHidden(cfg.providerSettings, game.category))
    throw new GameApiError(404, "This game is not available right now");

  const url = await launchOnRow(row, parsed.rawId, language, userId);
  return { url, game };
}

async function launchOnRow(row: ApiRow, rawId: string, language: string, userId: string) {
  if (row.kind === "bigbang") {
    return launchBigBangDemo(
      { slug: row.slug, baseUrl: row.base_url, apiKey: bigBangKey(row.api_key) },
      rawId,
      language,
    );
  }
  const vars = { game_id: rawId, language, user_id: userId, demo: "true" };
  const body = row.launch_body ?? { game_id: "{{game_id}}", language: "{{language}}", demo: true };
  const res = await customRequest(row, row.launch_method, row.launch_path, body, vars);
  const url = typeof res === "string" ? res.trim() : getPath(res, row.launch_url_path);
  if (typeof url !== "string" || !/^https?:\/\//i.test(url))
    throw new GameApiError(502, `${row.name} did not return a game link at "${row.launch_url_path}"`);
  return url;
}

/** Admin "Test connection": loads the list fresh and reports what the site would show. */
export async function testApi(row: ApiRow, withLaunch: boolean) {
  const started = Date.now();
  let raw: unknown = null;
  let games: Game[];
  if (row.kind === "bigbang") {
    games = (await fetchApiCatalog(row)).games;
  } else {
    raw = await customRequest(row, row.list_method, row.list_path, row.list_body, {});
    games = mapCustomGames(row, raw);
  }
  const listMs = Date.now() - started;
  const items = row.kind === "bigbang" ? null : getPath(raw, row.list_items_path);
  const firstRaw = Array.isArray(items) ? items[0] : row.kind === "bigbang" ? null : raw;
  let launch: { ok: boolean; message: string } | null = null;
  if (withLaunch && games[0]) {
    try {
      const rawId = parseGameKey(games[0].id)?.rawId ?? "";
      const url = await launchOnRow(row, rawId, "en", "admin-test");
      launch = { ok: true, message: `Opened "${games[0].title}": ${url.slice(0, 100)}` };
    } catch (e) {
      launch = { ok: false, message: e instanceof Error ? e.message : "Launch failed" };
    }
  }
  return {
    count: games.length,
    listMs,
    sample: games.slice(0, 6),
    firstRaw: firstRaw == null ? null : JSON.stringify(firstRaw, null, 2).slice(0, 4000),
    launch,
  };
}
