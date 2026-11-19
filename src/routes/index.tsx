import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  Flame,
  Heart,
  LayoutGrid,
  Megaphone,
  Rocket,
  Search,
  Sparkles,
  Tv,
  Gamepad2,
} from "lucide-react";
import { AppShell } from "@/components/site/AppShell";
import { HeroCarousel } from "@/components/site/HeroCarousel";
import { GameRow } from "@/components/site/GameRow";
import { GameGrid } from "@/components/site/GameGrid";
import { ProviderStrip } from "@/components/site/ProviderStrip";
import { useFavorites } from "@/lib/favorites";
import { useAuth } from "@/lib/auth";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";
import type { GameQuery } from "@/lib/game-types";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: `${BRAND.name} — Slots, Live & Crash games` },
      { name: "description", content: `${BRAND.tagline} Sign up and get 1,000 free coins.` },
      { property: "og:title", content: `${BRAND.name} — Slots, Live & Crash games` },
      { property: "og:description", content: `${BRAND.tagline} Sign up and get 1,000 free coins.` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Tab = {
  key: string;
  label: string;
  icon: typeof Flame;
  query?: Omit<GameQuery, "offset" | "limit">;
};
const tabs: Tab[] = [
  { key: "home", label: "Home", icon: LayoutGrid },
  { key: "fav", label: "Favorites", icon: Heart },
  { key: "hot", label: "Hot", icon: Flame, query: { section: "hot" } },
  { key: "new", label: "New", icon: Sparkles, query: { section: "new" } },
  { key: "slot", label: "Slots", icon: Gamepad2, query: { gameType: "slot", section: "hot" } },
  { key: "live", label: "Live", icon: Tv, query: { gameType: "live" } },
  { key: "crash", label: "Crash", icon: Rocket, query: { gameType: "crash" } },
];

const notice =
  "🎉 স্বাগতম! রেজিস্টার করলেই ১,০০০ ফ্রি কয়েন • প্রতিদিন সাইন ইন করে বোনাস নিন • বন্ধুদের ইনভাইট করে VIP লেভেল বাড়ান • All coins are virtual and free to play 🎰";

function Index() {
  const [tab, setTab] = useState("home");
  const [q, setQ] = useState("");
  const navigate = useNavigate();
  const { favorites } = useFavorites();
  const { user, openAuth } = useAuth();
  const active = tabs.find((t) => t.key === tab);

  return (
    <AppShell>
      <HeroCarousel />

      <div className="mt-3 flex items-center gap-2 overflow-hidden rounded-full bg-surface px-3 py-1.5 text-xs text-muted-foreground">
        <Megaphone className="size-4 shrink-0 text-primary" />
        <div className="relative flex-1 overflow-hidden">
          <div className="flex w-max animate-marquee gap-16 whitespace-nowrap">
            <span>{notice}</span>
            <span aria-hidden>{notice}</span>
          </div>
        </div>
      </div>

      <form
        className="mt-3 flex h-11 items-center gap-2 rounded-full border border-border bg-surface px-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim()) navigate({ to: "/games", search: { q: q.trim() } });
        }}
      >
        <Search className="size-4 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search games…"
          className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </form>

      <div className="sticky top-14 z-20 -mx-3 mt-3 bg-background/95 px-3 py-2 backdrop-blur md:-mx-5 md:px-5">
        <div className="flex gap-2 overflow-x-auto scrollbar-none">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm transition",
                tab === t.key
                  ? "bg-gradient-primary font-semibold text-primary-foreground shadow-glow"
                  : "bg-surface text-muted-foreground hover:text-foreground",
              )}
            >
              <t.icon className="size-4" />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "home" ? (
        <>
          <GameRow
            title="Hot Games"
            icon="🔥"
            query={{ section: "hot", limit: 18 }}
            more={{ section: "hot" }}
          />
          <GameRow
            title="Crash Games"
            icon="🚀"
            query={{ gameType: "crash", limit: 18 }}
            more={{ type: "crash" }}
          />
          <GameRow
            title="Recommended Slots"
            icon="🎰"
            query={{ gameType: "slot", provider: "Pragmatic", limit: 18 }}
            more={{ provider: "Pragmatic" }}
          />
          <GameRow
            title="Live Casino"
            icon="🎲"
            query={{ gameType: "live", limit: 18 }}
            more={{ type: "live" }}
          />
          <ProviderStrip />
          <GameRow
            title="PG Soft"
            icon="🀄"
            query={{ provider: "PGSoft", limit: 18 }}
            more={{ provider: "PGSoft" }}
          />
          <GameRow
            title="JILI"
            icon="🐉"
            query={{ provider: "JILI", limit: 18 }}
            more={{ provider: "JILI" }}
          />
          <GameRow
            title="New Arrivals"
            icon="✨"
            query={{ section: "new", limit: 18 }}
            more={{ section: "new" }}
          />
        </>
      ) : tab === "fav" ? (
        <div className="mt-4">
          {!user ? (
            <div className="rounded-xl bg-surface p-8 text-center text-sm text-muted-foreground">
              <p>Log in to save your favourite games.</p>
              <button
                className="mt-3 rounded-full bg-gradient-primary px-5 py-2 font-semibold text-primary-foreground"
                onClick={() => openAuth("login")}
              >
                Login
              </button>
            </div>
          ) : (
            <GameGrid games={favorites} />
          )}
        </div>
      ) : (
        <div className="mt-4">{active?.query && <GameGrid query={active.query} />}</div>
      )}
    </AppShell>
  );
}
