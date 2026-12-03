import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { listProviders } from "@/lib/games.functions";
import { BRAND } from "@/lib/brand";

export function Footer() {
  const { data: providers } = useQuery({
    queryKey: ["providers"],
    queryFn: () => listProviders(),
    staleTime: 10 * 60_000,
  });
  return (
    <footer className="mt-10 border-t border-border bg-sidebar px-4 pb-24 pt-8 text-sm text-muted-foreground lg:pb-8">
      <h3 className="mb-3 font-display text-lg text-foreground">Game Providers</h3>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-8">
        {(providers ?? []).slice(0, 24).map((p) => (
          <Link
            key={p.slug}
            to="/games"
            search={{ provider: p.slug }}
            className="flex h-12 items-center justify-center rounded-lg bg-surface px-2 grayscale transition hover:grayscale-0"
            title={`${p.name} (${p.games})`}
          >
            {p.logo ? (
              <img
                src={p.logo}
                alt={p.name}
                loading="lazy"
                className="max-h-8 max-w-full object-contain"
              />
            ) : (
              <span className="text-xs">{p.name}</span>
            )}
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-3">
        <div>
          <p className="font-display text-xl text-gradient-gold">{BRAND.name}</p>
          <p className="mt-2 max-w-sm text-xs leading-relaxed">
            {BRAND.tagline} All coins on this site are virtual, are free to claim and cannot be
            exchanged for money.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <Link to="/promotion" className="hover:text-foreground">
            Promotion
          </Link>
          <Link to="/vip" className="hover:text-foreground">
            VIP Club
          </Link>
          <Link to="/support" className="hover:text-foreground">
            Help Center
          </Link>
          <Link to="/install" className="hover:text-foreground">
            Install App
          </Link>
          <Link to="/invite" className="hover:text-foreground">
            Invite Friends
          </Link>
          <Link to="/games" search={{}} className="hover:text-foreground">
            All Games
          </Link>
          <Link to="/support" className="hover:text-foreground">
            Customer Service
          </Link>
        </div>
        <div className="flex items-start gap-3 text-xs">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-brand-red font-bold text-brand-red">
            18+
          </span>
          <p className="flex gap-1">
            <ShieldCheck className="size-4 shrink-0 text-success" />
            Play responsibly. This site is for entertainment only and is meant for adults 18 years
            or older.
          </p>
        </div>
      </div>

      <div className="mt-8 flex items-center gap-3 border-t border-border pt-4 text-[11px]">
        <span>
          © {new Date().getFullYear()} {BRAND.name}. All rights reserved.
        </span>
        <span aria-hidden>·</span>
        <Link to="/admin" className="opacity-60 hover:text-foreground hover:opacity-100">
          Admin
        </Link>
      </div>
    </footer>
  );
}
