import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { MemberLayout } from "@/components/site/MemberLayout";
import { GameHistoryReport } from "@/components/site/GameHistoryReport";
import { Button } from "@/components/ui/button";
import { useGamePlays, rpcErrorMessage } from "@/lib/history";
import { periodStart } from "@/lib/history-report";
import { BRAND } from "@/lib/brand";
export const Route = createFileRoute("/bet-history")({
  head: () => ({
    meta: [
      { title: `Game History — ${BRAND.name}` },
      { name: "description", content: "Per-game demo launches, providers and session history." },
      { property: "og:title", content: `Game History — ${BRAND.name}` },
      {
        property: "og:description",
        content: "Review demo launch counts and individual game activity.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BetHistoryPage,
});
function BetHistoryPage() {
  const [days, setDays] = useState(7);
  const since = useMemo(() => periodStart(days), [days]);
  const q = useGamePlays(since);
  return (
    <MemberLayout
      title="Game History"
      right={
        <Button
          variant="ghost"
          size="icon"
          aria-label="Refresh game history"
          onClick={() => void q.refetch()}
        >
          <RefreshCw className="size-4" />
        </Button>
      }
    >
      <div className="space-y-4 p-4">
        <div className="flex gap-2">
          {[1, 7, 30].map((d) => (
            <Button
              key={d}
              size="sm"
              variant={days === d ? "brand" : "outline"}
              onClick={() => setDays(d)}
            >
              {d === 1 ? "Today" : `${d} days`}
            </Button>
          ))}
        </div>
        {q.isLoading ? (
          <div className="h-40 animate-pulse bg-muted" />
        ) : q.error ? (
          <p role="alert" className="text-sm text-brand-red">
            {rpcErrorMessage(q.error)}
          </p>
        ) : (
          <GameHistoryReport rows={q.data ?? []} />
        )}
      </div>
    </MemberLayout>
  );
}
