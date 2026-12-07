import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Building2, Gamepad2, Search } from "lucide-react";
import { AppShell } from "@/components/site/AppShell";
import { ProviderCard } from "@/components/site/ProviderCard";
import { listProviders } from "@/lib/games.functions";
import { BRAND } from "@/lib/brand";

export const Route = createFileRoute("/providers")({
  head: () => ({
    meta: [
      { title: `Game Providers — ${BRAND.name}` },
      { name: "description", content: "Explore every game provider, compare catalog sizes and open each provider's full game collection." },
      { property: "og:title", content: `Game Providers — ${BRAND.name}` },
      { property: "og:description", content: "Browse all available game providers and their complete demo game collections." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProvidersPage,
});

function ProvidersPage() {
  const [search, setSearch] = useState("");
  const providers = useQuery({
    queryKey: ["providers"],
    queryFn: () => listProviders(),
    staleTime: 10 * 60_000,
  });
  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return (providers.data ?? []).filter((provider) => provider.name.toLowerCase().includes(needle));
  }, [providers.data, search]);
  const gameCount = (providers.data ?? []).reduce((sum, provider) => sum + provider.games, 0);

  return (
    <AppShell>
      <div className="flex items-start justify-between gap-4 py-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Game directory</p>
          <h1 className="mt-1 font-display text-3xl tracking-wide md:text-4xl">Providers</h1>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">Choose a provider to see its complete game collection.</p>
        </div>
        <Link to="/" className="shrink-0 pt-2 text-sm text-primary">Back to lobby</Link>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-border bg-card p-4">
          <Building2 className="size-5 text-primary" />
          <p className="mt-3 text-2xl font-bold tabular-nums">{providers.data?.length ?? 0}</p>
          <p className="text-xs text-muted-foreground">Available providers</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <Gamepad2 className="size-5 text-primary" />
          <p className="mt-3 text-2xl font-bold tabular-nums">{gameCount.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground">Provider games</p>
        </div>
      </div>

      <label className="mt-5 flex h-12 items-center gap-2 rounded-xl border border-border bg-card px-4 focus-within:border-primary">
        <Search className="size-4 text-muted-foreground" />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search providers…"
          aria-label="Search providers"
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </label>

      {providers.isLoading ? (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {Array.from({ length: 10 }, (_, index) => <div key={index} className="h-40 animate-pulse rounded-2xl bg-card" />)}
        </div>
      ) : providers.error ? (
        <p role="alert" className="mt-5 rounded-xl bg-card p-6 text-sm text-brand-red">Providers could not load. Please try again.</p>
      ) : filtered.length ? (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {filtered.map((provider) => <ProviderCard key={provider.slug} provider={provider} />)}
        </div>
      ) : (
        <p className="mt-5 rounded-xl bg-card py-16 text-center text-sm text-muted-foreground">No providers match your search.</p>
      )}
    </AppShell>
  );
}
