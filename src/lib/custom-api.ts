// Pure helpers for the configurable "custom" game API adapter (shared by server code and tests).

/** Reads a dotted path such as "data.games" or "result.items.0.url". Empty path = the value itself. */
export function getPath(obj: unknown, path: string): unknown {
  if (!path.trim()) return obj;
  let cur: unknown = obj;
  for (const part of path.split(".").map((p) => p.trim()).filter(Boolean)) {
    if (cur == null) return undefined;
    if (Array.isArray(cur) && /^\d+$/.test(part)) cur = cur[Number(part)];
    else if (typeof cur === "object") cur = (cur as Record<string, unknown>)[part];
    else return undefined;
  }
  return cur;
}

/** Replaces {{name}} placeholders in strings, objects and arrays. */
export function fillTemplate<T>(tpl: T, vars: Record<string, string>): T {
  const sub = (s: string) => s.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k: string) => vars[k] ?? "");
  const walk = (v: unknown): unknown => {
    if (typeof v === "string") {
      const whole = /^\{\{\s*(\w+)\s*\}\}$/.exec(v);
      // Keep numeric ids numeric when the whole value is one placeholder.
      if (whole && whole[1] === "game_id" && /^\d+$/.test(vars["game_id"] ?? "")) return Number(vars["game_id"]);
      return sub(v);
    }
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === "object")
      return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    return v;
  };
  return walk(tpl) as T;
}

export type AuthConfig = { auth_type: string; auth_name: string; apiKey: string };

/** Builds headers and query params for the four supported login styles. */
export function authParts(a: AuthConfig): { headers: Record<string, string>; query: Record<string, string> } {
  if (!a.apiKey || a.auth_type === "none") return { headers: {}, query: {} };
  if (a.auth_type === "bearer") return { headers: { Authorization: `Bearer ${a.apiKey}` }, query: {} };
  if (a.auth_type === "query") return { headers: {}, query: { [a.auth_name || "api_key"]: a.apiKey } };
  return { headers: { [a.auth_name || "X-API-Key"]: a.apiKey }, query: {} };
}

export function joinUrl(base: string, path: string, query: Record<string, string> = {}): string {
  const url = new URL(base.replace(/\/+$/, "") + "/" + path.replace(/^\/+/, ""));
  for (const [k, v] of Object.entries(query)) url.searchParams.set(k, v);
  return url.toString();
}
