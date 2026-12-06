import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  Wallet,
  ClipboardCheck,
  Coins,
  Gamepad2,
  UserPlus,
  Users,
  UserX,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { BRAND, formatCoins } from "@/lib/brand";
import { Badge, Empty, PageHeader, Panel, StatCard, shortDate } from "@/components/admin/ui";

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: [
      { title: `Dashboard — ${BRAND.name} Admin` },
      { name: "description", content: "Live overview of players, coins and game plays." },
      { property: "og:title", content: `Dashboard — ${BRAND.name} Admin` },
      { property: "og:description", content: "Live overview of players, coins and game plays." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: Dashboard,
});

type Stats = {
  players: number;
  players_today: number;
  blocked: number;
  coins_total: number;
  plays_total: number;
  plays_today: number;
  coins_given_today: number;
  top_games: { title: string; provider: string; plays: number }[];
  daily: { day: string; signups: number; plays: number }[];
};

function Dashboard() {
  const stats = useQuery({
    queryKey: ["admin-stats"],
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_stats");
      if (error) throw error;
      return data as unknown as Stats;
    },
  });
  const recent = useQuery({
    queryKey: ["admin-recent-players"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, phone, nickname, coins, created_at, is_blocked")
        .order("created_at", { ascending: false })
        .limit(6);
      if (error) throw error;
      return data;
    },
  });
  const s = stats.data;
  const maxDaily = Math.max(1, ...(s?.daily ?? []).map((d) => Math.max(d.plays, d.signups)));

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Everything happening on your site at a glance." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Players"
          value={s?.players ?? "—"}
          hint={`+${s?.players_today ?? 0} today`}
          icon={<Users className="size-5" />}
        />
        <StatCard
          label="Games played"
          value={s?.plays_total ?? "—"}
          hint={`${s?.plays_today ?? 0} today`}
          icon={<Gamepad2 className="size-5" />}
          tone="info"
        />
        <StatCard
          label="Coins in wallets"
          value={s ? formatCoins(s.coins_total) : "—"}
          hint={`${formatCoins(s?.coins_given_today ?? 0)} given today`}
          icon={<Coins className="size-5" />}
          tone="success"
        />
        <StatCard
          label="Blocked players"
          value={s?.blocked ?? "—"}
          icon={<UserX className="size-5" />}
          tone="red"
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel
          title="Last 7 days"
          className="lg:col-span-2"
          right={
            <div className="flex gap-3 text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1">
                <span className="size-2 rounded-full bg-primary" />
                Plays
              </span>
              <span className="flex items-center gap-1">
                <span className="size-2 rounded-full bg-info" />
                Sign-ups
              </span>
            </div>
          }
        >
          <div className="flex h-48 items-end gap-2 md:gap-4">
            {(s?.daily ?? []).map((d) => (
              <div key={d.day} className="flex flex-1 flex-col items-center gap-1.5">
                <div className="flex h-40 w-full items-end justify-center gap-1">
                  <div
                    className="w-1/2 max-w-6 rounded-t-md bg-gradient-primary"
                    style={{ height: `${(d.plays / maxDaily) * 100}%`, minHeight: d.plays ? 4 : 0 }}
                    title={`${d.plays} plays`}
                  />
                  <div
                    className="w-1/2 max-w-6 rounded-t-md bg-info"
                    style={{
                      height: `${(d.signups / maxDaily) * 100}%`,
                      minHeight: d.signups ? 4 : 0,
                    }}
                    title={`${d.signups} sign-ups`}
                  />
                </div>
                <span className="text-[10px] text-muted-foreground">
                  {new Date(d.day).toLocaleDateString("en-GB", { weekday: "short" })}
                </span>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Top games this week">
          {s && s.top_games.length === 0 && <Empty text="No games played yet" />}
          <ol className="space-y-2">
            {(s?.top_games ?? []).map((g, i) => (
              <li key={g.title + g.provider} className="flex items-center gap-3 text-sm">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-surface-2 text-xs font-bold text-gold">
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1 truncate">
                  {g.title}
                  <span className="ml-1 text-xs text-muted-foreground">· {g.provider}</span>
                </span>
                <span className="text-xs tabular-nums text-muted-foreground">{g.plays}</span>
              </li>
            ))}
          </ol>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel
          title="Newest players"
          right={
            <Link to="/admin/players" className="text-xs text-primary">
              See all
            </Link>
          }
        >
          <ul className="divide-y divide-border">
            {(recent.data ?? []).map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-2.5 text-sm">
                <UserPlus className="size-4 text-primary" />
                <span className="flex-1 truncate">{p.nickname || p.phone}</span>
                {p.is_blocked && <Badge tone="red">Blocked</Badge>}
                <span className="tabular-nums text-gold">{formatCoins(p.coins)}</span>
                <span className="hidden text-xs text-muted-foreground sm:inline">
                  {shortDate(p.created_at)}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Quick actions">
          <div className="grid grid-cols-2 gap-2">
            {[
              { to: "/admin/apis", label: "Connect a game API", icon: Activity },
              { to: "/admin/requests", label: "Review coin requests", icon: ClipboardCheck },
              { to: "/admin/withdrawals", label: "Review withdrawals", icon: Wallet },
              { to: "/admin/turnover", label: "Coin turnover report", icon: Coins },
              { to: "/admin/games", label: "Hide or feature games", icon: Gamepad2 },
              { to: "/admin/promos", label: "Create a promo code", icon: Coins },
              { to: "/admin/settings", label: "Change notice & bonuses", icon: Users },
            ].map((a) => (
              <Link
                key={a.to}
                to={a.to}
                className="flex items-center gap-2 rounded-xl border border-border bg-surface p-3 text-sm hover:border-primary"
              >
                <a.icon className="size-4 text-primary" />
                {a.label}
              </Link>
            ))}
          </div>
        </Panel>
      </div>
    </>
  );
}
