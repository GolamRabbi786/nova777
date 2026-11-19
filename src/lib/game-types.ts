export type GameType = "slot" | "live" | "crash";

export type Game = {
  id: number;
  title: string;
  provider: string;
  category: string;
  thumbnail: string | null;
  gameType: GameType;
};

export type Provider = { slug: string; name: string; logo: string | null; games: number };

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

/** Deterministic hash so "hot" and "new" picks stay stable between requests. */
function score(id: number, salt: number): number {
  let x = (id ^ salt) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b) >>> 0;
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
      const i = HOT_PROVIDERS.indexOf(g.category);
      return i === -1 ? 99 : i;
    };
    list = [...list].sort((a, b) => rank(a) - rank(b) || score(a.id, 7) - score(b.id, 7));
  } else if (q.section === "new") {
    list = [...list].sort((a, b) => b.id - a.id);
  }
  const offset = q.offset ?? 0;
  const limit = q.limit ?? 24;
  return { items: list.slice(offset, offset + limit), total: list.length };
}
