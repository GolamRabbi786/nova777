import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Building2, Eye, EyeOff, RefreshCw, Search, Star } from "lucide-react";
import { toast } from "sonner";
import { BRAND } from "@/lib/brand";
import { adminListProviders, adminSaveProvider } from "@/lib/admin.functions";
import type { Provider } from "@/lib/game-types";
import { ProviderLogo } from "@/components/site/ProviderLogo";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge, Empty, PageHeader, Panel, inputCls } from "@/components/admin/ui";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/providers")({
  head: () => ({
    meta: [
      { title: `Providers — ${BRAND.name} Admin` },
      { name: "description", content: "Control provider logos, visibility, featured status and lobby ordering." },
      { property: "og:title", content: `Providers — ${BRAND.name} Admin` },
      { property: "og:description", content: "Manage every connected game provider from one place." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ProvidersAdmin,
});

type ProviderPatch = { hidden?: boolean; featured?: boolean; logo_url?: string | null; sort_order?: number };

function ProvidersAdmin() {
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const list = useServerFn(adminListProviders);
  const save = useServerFn(adminSaveProvider);
  const providers = useQuery({ queryKey: ["admin-providers"], queryFn: () => list() });
  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return (providers.data ?? []).filter((provider) => provider.name.toLowerCase().includes(needle));
  }, [providers.data, search]);

  async function update(provider: Provider, patch: ProviderPatch) {
    setBusy(provider.slug);
    try {
      await save({
        data: {
          slug: provider.slug,
          logo_url: patch.logo_url === undefined ? provider.logoOverride ?? null : patch.logo_url,
          hidden: patch.hidden ?? !!provider.hidden,
          featured: patch.featured ?? !!provider.featured,
          sort_order: patch.sort_order ?? provider.sortOrder ?? 0,
        },
      });
      toast.success(`${provider.name} updated`);
      await providers.refetch();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update provider");
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <PageHeader
        title="Providers"
        subtitle="Control every provider's logo, lobby order and availability"
        actions={<Button variant="soft" size="icon" aria-label="Refresh providers" onClick={() => void providers.refetch()}><RefreshCw /></Button>}
      />
      <div className="mb-5 grid grid-cols-3 gap-3">
        {[
          { label: "Providers", value: providers.data?.length ?? 0 },
          { label: "Visible", value: (providers.data ?? []).filter((p) => !p.hidden).length },
          { label: "Hidden", value: (providers.data ?? []).filter((p) => p.hidden).length },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-border bg-card p-4">
            <p className="text-2xl font-bold tabular-nums">{item.value}</p>
            <p className="text-xs text-muted-foreground">{item.label}</p>
          </div>
        ))}
      </div>
      <label className="mb-5 flex h-11 max-w-md items-center gap-2 rounded-lg border border-input bg-background px-3 focus-within:border-primary">
        <Search className="size-4 text-muted-foreground" />
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search providers" aria-label="Search providers" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
      </label>
      {providers.isLoading ? (
        <div className="h-60 animate-pulse rounded-xl bg-card" />
      ) : providers.error ? (
        <p role="alert" className="text-brand-red">{providers.error instanceof Error ? providers.error.message : "Could not load providers"}</p>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {filtered.map((provider) => (
            <ProviderAdminCard key={provider.slug} provider={provider} busy={busy === provider.slug} onSave={(patch) => update(provider, patch)} />
          ))}
        </div>
      )}
      {!providers.isLoading && !filtered.length && <Empty text="No providers match" />}
    </>
  );
}

function ProviderAdminCard({ provider, busy, onSave }: { provider: Provider; busy: boolean; onSave: (patch: ProviderPatch) => Promise<void> }) {
  const [logo, setLogo] = useState(provider.logoOverride ?? "");
  const [order, setOrder] = useState(String(provider.sortOrder ?? 0));

  return (
    <Panel className={cn(provider.hidden && "opacity-70")}>
      <div className="flex items-start gap-4">
        <ProviderLogo provider={{ name: provider.name, logo: logo.trim() || provider.logo }} className="h-16 w-32 shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold">{provider.name}</h2>
            {provider.hidden ? <Badge tone="red">Hidden</Badge> : <Badge tone="success">Visible</Badge>}
            {provider.featured && <Badge tone="gold">Featured</Badge>}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{provider.games.toLocaleString()} games · {provider.slug}</p>
        </div>
        <Switch checked={!provider.hidden} disabled={busy} onCheckedChange={(visible) => void onSave({ hidden: !visible })} aria-label={`${visibleLabel(provider.hidden)} ${provider.name}`} />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_7rem]">
        <label className="text-xs text-muted-foreground">
          Logo URL
          <input className={cn(inputCls, "mt-1")} type="url" value={logo} onChange={(event) => setLogo(event.target.value)} placeholder="https:// provider logo" />
        </label>
        <label className="text-xs text-muted-foreground">
          Display order
          <input className={cn(inputCls, "mt-1")} type="number" value={order} onChange={(event) => setOrder(event.target.value)} />
        </label>
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">Leave the logo empty to use the image supplied by the game API.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" variant="soft" disabled={busy} onClick={() => void onSave({ logo_url: logo.trim() || null, sort_order: Number(order) || 0 })}>
          <Building2 /> Save logo & order
        </Button>
        <Button size="sm" variant={provider.featured ? "hero" : "soft"} disabled={busy} onClick={() => void onSave({ featured: !provider.featured })}>
          <Star /> {provider.featured ? "Remove featured" : "Feature provider"}
        </Button>
        <Button size="sm" variant="soft" disabled={busy} onClick={() => void onSave({ hidden: !provider.hidden })}>
          {provider.hidden ? <Eye /> : <EyeOff />} {provider.hidden ? "Show games" : "Hide games"}
        </Button>
      </div>
    </Panel>
  );
}

function visibleLabel(hidden?: boolean) {
  return hidden ? "Show" : "Hide";
}
