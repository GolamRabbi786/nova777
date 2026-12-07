import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Star } from "lucide-react";
import type { Provider } from "@/lib/game-types";
import { ProviderLogo } from "./ProviderLogo";

export function ProviderCard({ provider }: { provider: Provider }) {
  return (
    <Link
      to="/games"
      search={{ provider: provider.slug }}
      className="group relative overflow-hidden rounded-2xl border border-border bg-card p-3 shadow-card transition duration-200 hover:-translate-y-0.5 hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      aria-label={`View all ${provider.games} games from ${provider.name}`}
    >
      {provider.featured && (
        <span className="absolute right-2 top-2 z-10 rounded-full bg-primary/15 p-1.5 text-primary" title="Featured provider">
          <Star className="size-3 fill-current" />
        </span>
      )}
      <ProviderLogo provider={provider} className="h-20 bg-surface" imageClassName="transition duration-200 group-hover:scale-105" />
      <div className="mt-3 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{provider.name}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{provider.games.toLocaleString()} games</p>
        </div>
        <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition group-hover:text-primary" />
      </div>
    </Link>
  );
}
