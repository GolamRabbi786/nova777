import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { listProviders } from "@/lib/games.functions";
import { BRAND } from "@/lib/brand";
import { ProviderLogo } from "./ProviderLogo";

export function Footer() {
  const { data: providers } = useQuery({
    queryKey: ["providers"],
    queryFn: () => listProviders(),
    staleTime: 10 * 60_000,
  });
  return (
    <footer className="mt-10 border-t border-border bg-sidebar px-4 pb-24 pt-8 text-sm text-muted-foreground lg:pb-8">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="font-display text-lg text-foreground">Game Providers</h3>
        <Link to="/providers" className="flex items-center gap-1 text-xs font-semibold text-primary">
          All providers <ArrowRight className="size-3.5" />
        </Link>
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-8">
        {(providers ?? []).slice(0, 24).map((provider) => (
          <Link
            key={provider.slug}
            to="/games"
            search={{ provider: provider.slug }}
            className="rounded-lg transition hover:ring-1 hover:ring-primary"
            title={`${provider.name} (${provider.games} games)`}
          >
            <ProviderLogo provider={provider} className="h-14" imageClassName="grayscale transition hover:grayscale-0" />
            <span className="sr-only">{provider.name}</span>
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-3">
        <div>
          <p className="font-display text-xl text-gradient-gold">{BRAND.name}</p>
          <p className="mt-2 max-w-sm text-xs leading-relaxed">
            {BRAND.tagline} All coins on this site are virtual, are free to claim and cannot be exchanged for money.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <Link to="/promotion" className="hover:text-foreground">Promotion</Link>
          <Link to="/vip" className="hover:text-foreground">VIP Club</Link>
          <Link to="/support" className="hover:text-foreground">Help Center</Link>
          <Link to="/install" className="hover:text-foreground">Install App</Link>
          <Link to="/invite" className="hover:text-foreground">Invite Friends</Link>
          <Link to="/games" search={{}} className="hover:text-foreground">All Games</Link>
          <Link to="/providers" className="hover:text-foreground">Providers</Link>
          <Link to="/support" className="hover:text-foreground">Customer Service</Link>
        </div>
        <div className="flex items-start gap-3 text-xs">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-brand-red font-bold text-brand-red">18+</span>
          <p className="flex gap-1">
            <ShieldCheck className="size-4 shrink-0 text-success" />
            Play responsibly. This site is for entertainment only and is meant for adults 18 years or older.
          </p>
        </div>
      </div>

      <div className="mt-8 flex items-center gap-3 border-t border-border pt-4 text-[11px]">
        <span>© {new Date().getFullYear()} {BRAND.name}. All rights reserved.</span>
        <span aria-hidden>·</span>
        <Link to="/admin" className="opacity-60 hover:text-foreground hover:opacity-100">Admin</Link>
      </div>
    </footer>
  );
}
