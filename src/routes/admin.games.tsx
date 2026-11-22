import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { EyeOff, Eye, RefreshCw, Search, Star } from "lucide-react";
import { toast } from "sonner";
import { BRAND } from "@/lib/brand";
import { adminListApis, adminListGames, adminRefreshCatalog, adminSetGameFlag } from "@/lib/admin.functions";
import type { Game } from "@/lib/game-types";
import { Button } from "@/components/ui/button";
import { Badge, Empty, PageHeader, Pager, Panel } from "@/components/admin/ui";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/games")({
  head: () => ({
    meta: [
      { title: `Games — ${BRAND.name} Admin` },
      { name: "description", content: "Hide games from the lobby or feature them at the top." },
      { property: "og:title", content: `Games — ${BRAND.name} Admin` },
      { property: "og:description", content: "Hide games from the lobby or feature them at the top." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: GamesAdmin,
});

function GamesAdmin() {
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const [source, setSource] = useState("");
  const [filter, setFilter] = useState<"all" | "hidden" | "featured">("all");
  const [page, setPage] = useState(0);
  const list = useServerFn(adminListGames);
  const apis = useServerFn(adminListApis);
  const setFlag = useServerFn(adminSetGameFlag);
  const refresh = useServerFn(adminRefreshCatalog);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setTerm(q.trim());
      setPage(0);
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const apiList = useQuery({ queryKey: ["admin-apis"], queryFn: () => apis() });
  const games = useQuery({
    queryKey: ["admin-games", term, source, filter, page],
    queryFn: () => list({ data: { q: term || undefined, source: source || undefined, filter, offset: page * 48 } }),
  });

  async function toggle(g: Game, field: "hidden" | "featured") {
    const next = { hidden: !!g.hidden, featured: !!g.featured, [field]: !g[field] };
    try {
      await setFlag({ data: { game_key: g.id, title: g.title, ...next } });
      toast.success(
        field === "hidden"
          ? next.hidden ? `"${g.title}" hidden from players` : `"${g.title}" visible again`
          : next.featured ? `"${g.title}" featured` : `"${g.title}" no longer featured`,
      );
      games.refetch();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not update");
    }
  }

  return (
    <>
      <PageHeader
        title="Games"
        subtitle={`${games.data?.total ?? 0} games from your connected APIs`}
        actions={
          <Button
            variant="soft"
            disabled={refreshing}
            onClick={async () => {
              setRefreshing(true);
              try {
                const r = await refresh();
                toast.success(`Game list reloaded: ${r.count} games`);
                games.refetch();
              } catch (e) {
                toast.error(e instanceof Error ? e.message : "Could not reload");
              } finally {
                setRefreshing(false);
              }
            }}
          >
            <RefreshCw className={cn(refreshing && "animate-spin")} /> Reload game list
          </Button>
        }
      />
      <Panel>
        <div className="mb-4 flex flex-wrap gap-2">
          <label className="flex h-10 min-w-56 flex-1 items-center gap-2 rounded-lg border border-input bg-background px-3 focus-within:border-primary">
            <Search className="size-4 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search game or provider" className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
          </label>
          <select value={source} onChange={(e) => { setSource(e.target.value); setPage(0); }} className="h-10 rounded-lg border border-input bg-background px-3 text-sm">
            <option value="">All APIs</option>
            {(apiList.data ?? []).map((a) => (
              <option key={a.slug} value={a.slug}>{a.name}</option>
            ))}
          </select>
          {(["all", "featured", "hidden"] as const).map((f) => (
            <Button key={f} size="sm" className="h-10 px-4 capitalize" variant={filter === f ? "hero" : "soft"} onClick={() => { setFilter(f); setPage(0); }}>
              {f}
            </Button>
          ))}
        </div>

        {games.isLoading && <div className="h-60 animate-pulse rounded-xl bg-surface" />}
        {games.error && <p className="py-6 text-center text-sm text-brand-red">{(games.error as Error).message}</p>}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
          {(games.data?.items ?? []).map((g) => (
            <div key={g.id} className={cn("overflow-hidden rounded-xl border border-border bg-surface", g.hidden && "opacity-50")}>
              <div className="relative aspect-square bg-surface-2">
                {g.thumbnail && <img src={g.thumbnail} alt="" loading="lazy" className="h-full w-full object-cover" />}
                <div className="absolute left-1.5 top-1.5 flex gap-1">
                  {g.featured && <Badge tone="gold">Featured</Badge>}
                  {g.hidden && <Badge tone="red">Hidden</Badge>}
                </div>
              </div>
              <div className="space-y-2 p-2">
                <div>
                  <p className="truncate text-sm font-semibold">{g.title}</p>
                  <p className="truncate text-[11px] text-muted-foreground">{g.provider} · {g.gameType} · {g.source}</p>
                </div>
                <div className="grid grid-cols-2 gap-1">
                  <Button size="sm" variant={g.featured ? "hero" : "soft"} onClick={() => toggle(g, "featured")} aria-label="Feature">
                    <Star /> {g.featured ? "Unstar" : "Star"}
                  </Button>
                  <Button size="sm" variant={g.hidden ? "brand" : "soft"} onClick={() => toggle(g, "hidden")} aria-label="Hide">
                    {g.hidden ? <Eye /> : <EyeOff />} {g.hidden ? "Show" : "Hide"}
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
        {games.data && games.data.items.length === 0 && <Empty text="No games match" />}
        <Pager page={page} pages={Math.max(1, Math.ceil((games.data?.total ?? 0) / 48))} setPage={setPage} />
      </Panel>
    </>
  );
}
