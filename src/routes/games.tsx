import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, X } from "lucide-react";
import { AppShell } from "@/components/site/AppShell";
import { GameGrid } from "@/components/site/GameGrid";
import { ProviderLogo } from "@/components/site/ProviderLogo";
import { listProviders } from "@/lib/games.functions";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

type GamesSearch = {
  section?: "hot" | "new" | "all";
  type?: "slot" | "live" | "crash";
  provider?: string;
  q?: string;
};

export const Route = createFileRoute("/games")({
  validateSearch: (s: Record<string, unknown>): GamesSearch => {
    const out: GamesSearch = {};
    if (s["section"] === "hot" || s["section"] === "new" || s["section"] === "all")
      out.section = s["section"];
    if (s["type"] === "slot" || s["type"] === "live" || s["type"] === "crash") out.type = s["type"];
    if (typeof s["provider"] === "string" && s["provider"])
      out.provider = s["provider"].slice(0, 80);
    if (typeof s["q"] === "string" && s["q"]) out.q = s["q"].slice(0, 80);
    return out;
  },
  head: () => ({
    meta: [
      { title: `All Games — ${BRAND.name}` },
      {
        name: "description",
        content: "Browse 3,800+ slots, live casino tables and crash games by provider.",
      },
      { property: "og:title", content: `All Games — ${BRAND.name}` },
      {
        property: "og:description",
        content: "Browse 3,800+ slots, live casino tables and crash games by provider.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: GamesPage,
});

const types = [
  { key: undefined, label: "All" },
  { key: "slot", label: "Slots" },
  { key: "live", label: "Live" },
  { key: "crash", label: "Crash" },
] as const;

function GamesPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/games" });
  const [q, setQ] = useState(search.q ?? "");
  const { data: providers } = useQuery({
    queryKey: ["providers"],
    queryFn: () => listProviders(),
    staleTime: 10 * 60_000,
  });

  useEffect(() => setQ(search.q ?? ""), [search.q]);

  const set = (patch: { [K in keyof GamesSearch]?: GamesSearch[K] | undefined }) =>
    navigate({
      search: (prev) => {
        const merged: Record<string, unknown> = { ...prev, ...patch };
        Object.keys(merged).forEach((k) => merged[k] === undefined && delete merged[k]);
        return merged as GamesSearch;
      },
    });

  const selectedProvider = providers?.find((p) => p.slug === search.provider);
  const providerName = selectedProvider?.name ?? search.provider;
  const title = search.q
    ? `Results for “${search.q}”`
    : providerName
      ? providerName
      : search.section === "hot"
        ? "Hot Games"
        : search.section === "new"
          ? "New Arrivals"
          : search.type
            ? `${search.type[0]?.toUpperCase()}${search.type.slice(1)} Games`
            : "All Games";

  return (
    <AppShell>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl tracking-wide md:text-3xl">{title}</h1>
        <Link to="/" className="text-sm text-primary">
          Back to lobby
        </Link>
      </div>

      {selectedProvider && (
        <section className="mt-4 flex items-center gap-4 rounded-2xl border border-border bg-card p-4 shadow-card">
          <ProviderLogo provider={selectedProvider} className="h-20 w-36 shrink-0 bg-surface" />
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Provider collection</p>
            <p className="mt-1 text-sm text-muted-foreground">{selectedProvider.games.toLocaleString()} games available</p>
            <p className="mt-1 text-xs text-muted-foreground">Browse the full collection in demo mode.</p>
          </div>
        </section>
      )}

      <form
        className="mt-3 flex h-11 items-center gap-2 rounded-full border border-border bg-surface px-4"
        onSubmit={(e) => {
          e.preventDefault();
          set({ q: q.trim() || undefined });
        }}
      >
        <Search className="size-4 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search games…"
          className="flex-1 bg-transparent text-sm outline-none"
        />
        {search.q && (
          <button type="button" onClick={() => set({ q: undefined })} aria-label="Clear search">
            <X className="size-4 text-muted-foreground" />
          </button>
        )}
      </form>

      <div className="mt-3 flex gap-2 overflow-x-auto scrollbar-none">
        {types.map((t) => (
          <button
            key={t.label}
            onClick={() => set({ type: t.key })}
            className={cn(
              "shrink-0 rounded-full px-4 py-1.5 text-sm",
              search.type === t.key
                ? "bg-gradient-primary font-semibold text-primary-foreground"
                : "bg-surface text-muted-foreground",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-2 flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          onClick={() => set({ provider: undefined })}
          className={cn(
            "shrink-0 rounded-full border px-3 py-1 text-xs",
            !search.provider
              ? "border-primary text-primary"
              : "border-border text-muted-foreground",
          )}
        >
          All providers
        </button>
        {(providers ?? []).map((p) => (
          <button
            key={p.slug}
            onClick={() => set({ provider: p.slug })}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1 text-xs",
              search.provider === p.slug
                ? "border-primary text-primary"
                : "border-border text-muted-foreground",
            )}
          >
            {p.name}
          </button>
        ))}
      </div>

      <div className="mt-4">
        <GameGrid
          query={{
            section: search.section ?? (search.provider ? "all" : "hot"),
            ...(search.type ? { gameType: search.type } : {}),
            ...(search.provider ? { provider: search.provider } : {}),
            ...(search.q ? { q: search.q } : {}),
          }}
        />
      </div>
    </AppShell>
  );
}
