import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { CalendarDays } from "lucide-react";
import { MemberLayout, EmptyState } from "@/components/site/MemberLayout";
import { useGamePlays } from "@/lib/history";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/bet-history")({
  head: () => ({
    meta: [
      { title: `Game History — ${BRAND.name}` },
      { name: "description", content: "The games you played, by day and category." },
      { property: "og:title", content: `Game History — ${BRAND.name}` },
      { property: "og:description", content: "The games you played, by day and category." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BetHistoryPage,
});

const types = [
  { key: "slot", label: "Slot" },
  { key: "live", label: "Live" },
  { key: "crash", label: "Crash" },
] as const;
const ranges = [
  { key: 1, label: "Today" },
  { key: 7, label: "7 days" },
  { key: 30, label: "30 days" },
] as const;

function BetHistoryPage() {
  const [type, setType] = useState<"slot" | "live" | "crash">("slot");
  const [days, setDays] = useState<1 | 7 | 30>(1);
  const since = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (days - 1));
    return d.toISOString();
  }, [days]);
  const { data, isLoading } = useGamePlays(since);
  const rows = (data ?? []).filter((r) => r.game_type === type);

  return (
    <MemberLayout title="Game History">
      <div className="sticky top-14 z-20 bg-card">
        <div className="flex border-b border-border">
          {types.map((t) => (
            <button
              key={t.key}
              onClick={() => setType(t.key)}
              className={cn(
                "flex-1 py-3",
                type === t.key ? "border-b-2 border-info text-info" : "",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 p-2">
          <CalendarDays className="size-5 text-info" />
          {ranges.map((r) => (
            <button
              key={r.key}
              onClick={() => setDays(r.key)}
              className={cn(
                "rounded-lg border px-3 py-1 text-sm",
                days === r.key ? "border-info text-info" : "border-border text-muted-foreground",
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>
      {isLoading ? (
        <div className="m-4 h-32 animate-pulse rounded-xl bg-card" />
      ) : rows.length === 0 ? (
        <EmptyState text="No data" />
      ) : (
        <ul className="divide-y divide-border bg-card">
          {rows.map((r) => (
            <li key={r.id}>
              <Link
                to="/play/$gameId"
                params={{ gameId: r.game_key ?? String(r.game_id) }}
                className="flex items-center gap-3 px-4 py-3"
              >
                {r.thumbnail ? (
                  <img
                    src={r.thumbnail}
                    alt=""
                    className="h-14 w-10 rounded object-cover"
                    loading="lazy"
                  />
                ) : (
                  <span className="h-14 w-10 rounded bg-muted" />
                )}
                <div className="flex-1">
                  <p className="font-medium">{r.title}</p>
                  <p className="text-xs text-muted-foreground">{r.provider}</p>
                </div>
                <span className="text-xs text-muted-foreground">
                  {new Date(r.created_at).toLocaleString()}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <div className="fixed inset-x-0 bottom-16 z-20 grid grid-cols-2 gap-1 bg-muted px-8 py-3 text-sm lg:bottom-0">
        <div>
          Games played
          <p className="font-semibold text-success">{rows.length}</p>
        </div>
        <div>
          Mode
          <p className="font-semibold text-success">Free play</p>
        </div>
      </div>
    </MemberLayout>
  );
}
