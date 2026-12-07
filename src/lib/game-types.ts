export type GameType = "slot" | "live" | "crash";

export type Game = {
  /** Site-wide game key: plain number for BigBang (legacy), `<api-slug>:<id>` for other APIs. */
  id: string;
  title: string;
  provider: string;
  category: string;
  thumbnail: string | null;
  gameType: GameType;
  /** Which connected game API serves this game. */
  source?: string;
  /** Ordering hint for the "new" tab (higher = newer). */
  seq?: number;
  featured?: boolean;
  hidden?: boolean;
};

export type Provider = {
  slug: string;
  name: string;
  logo: string | null;
  games: number;
  hidden?: boolean;
  featured?: boolean;
  sortOrder?: number;
  /** Admin-entered URL; null means the API's own logo is used. */
  logoOverride?: string | null;
};

export type GameQuery = {
  section?: "hot" | "new" | "all";
  gameType?: GameType;
  provider?: string;
  q?: string;
  offset?: number;
  limit?: number;
};

export const HOT_PROVIDERS = [
  "Pragmatic",
  "PGSoft",
  "JILI",
  "Spribe",
  "Hacksaw",
  "BGaming",
  "Habanero",
  "Playtech",
];

export const BUILTIN_SOURCE = "bigbang";

/** BigBang keeps bare numeric keys so old favourites and history still open. */
export function makeGameKey(source: string, rawId: string | number): string {
  return source === BUILTIN_SOURCE ? String(rawId) : `${source}:${rawId}`;
}

export function parseGameKey(key: string): { source: string; rawId: string } | null {
  const k = key.trim();
  if (!k || k.length > 200) return null;
  const i = k.indexOf(":");
  if (i === -1) return /^\d+$/.test(k) ? { source: BUILTIN_SOURCE, rawId: k } : null;
  const source = k.slice(0, i);
  const rawId = k.slice(i + 1);
  if (!/^[a-z0-9][a-z0-9-]{1,30}$/.test(source) || !rawId) return null;
  return { source, rawId };
}

/** Maps any provider's type label onto the three lobby tabs. */
export function toGameType(value: unknown): GameType {
  const t = String(value ?? "").toLowerCase();
  if (t.includes("live") || t.includes("casino") || t.includes("table")) return "live";
  if (t.includes("crash") || t.includes("aviator") || t.includes("instant")) return "crash";
  return "slot";
}

/** Deterministic hash so "hot" picks stay stable between requests. */
function score(id: string, salt: number): number {
  let x = salt >>> 0;
  for (let i = 0; i < id.length; i++) x = Math.imul(x ^ id.charCodeAt(i), 0x45d9f3b) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}

export function filterGames(all: Game[], q: GameQuery): { items: Game[]; total: number } {
  let list = all;
  if (q.gameType) list = list.filter((g) => g.gameType === q.gameType);
  if (q.provider) list = list.filter((g) => g.category === q.provider || g.provider === q.provider);
  if (q.q) {
    const needle = q.q.toLowerCase().replace(/\s+/g, "");
    list = list.filter((g) => g.title.toLowerCase().replace(/\s+/g, "").includes(needle));
  }
  if (q.section === "hot") {
    const rank = (g: Game) => {
      if (g.featured) return -1;
      const i = HOT_PROVIDERS.indexOf(g.category);
      return i === -1 ? 99 : i;
    };
    list = [...list].sort((a, b) => rank(a) - rank(b) || score(a.id, 7) - score(b.id, 7));
  } else if (q.section === "new") {
    list = [...list].sort((a, b) => (b.seq ?? 0) - (a.seq ?? 0));
  } else {
    list = [...list].sort((a, b) => Number(!!b.featured) - Number(!!a.featured));
  }
  const offset = q.offset ?? 0;
  const limit = q.limit ?? 24;
  return { items: list.slice(offset, offset + limit), total: list.length };
}
