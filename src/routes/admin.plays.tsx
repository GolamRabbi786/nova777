import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { BRAND } from "@/lib/brand";
import { usePlayerNames } from "@/lib/admin";
import { periodStart, type PlayRow } from "@/lib/history-report";
import { rpcErrorMessage } from "@/lib/history";
import { Button } from "@/components/ui/button";
import { GameHistoryReport } from "@/components/site/GameHistoryReport";
import { PageHeader } from "@/components/admin/ui";
export const Route = createFileRoute("/admin/plays")({
  head: () => ({
    meta: [
      { title: `Game Activity — ${BRAND.name} Admin` },
      {
        name: "description",
        content: "Per-game player counts, demo launches and activity records.",
      },
      { property: "og:title", content: `Game Activity — ${BRAND.name} Admin` },
      {
        property: "og:description",
        content: "Inspect per-game demo activity and player launch history.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: PlaysPage,
});
function PlaysPage() {
  const [days, setDays] = useState(7);
  const since = useMemo(() => periodStart(days), [days]);
  const q = useQuery({
    queryKey: ["admin-plays-report", since],
    queryFn: async () => {
      const rows: PlayRow[] = [];
      for (let offset = 0; ; offset += 500) {
        const { data, error } = await supabase
          .from("game_plays")
          .select("*")
          .gte("created_at", since)
          .order("created_at", { ascending: false })
          .order("id")
          .range(offset, offset + 499);
        if (error) throw error;
        rows.push(...(data ?? []));
        if (!data || data.length < 500) return rows;
      }
    },
  });
  const names = usePlayerNames((q.data ?? []).map((r) => r.user_id));
  return (
    <>
      <PageHeader
        title="Game activity"
        subtitle="Per-game demo launch history"
        actions={
          <Button
            variant="soft"
            size="icon"
            aria-label="Refresh game activity"
            onClick={() => void q.refetch()}
          >
            <RefreshCw />
          </Button>
        }
      />
      <div className="mb-5 flex gap-2">
        {[1, 7, 30].map((d) => (
          <Button
            key={d}
            size="sm"
            variant={days === d ? "hero" : "soft"}
            onClick={() => setDays(d)}
          >
            {d === 1 ? "Today" : `${d} days`}
          </Button>
        ))}
      </div>
      {q.isLoading ? (
        <div className="h-40 animate-pulse bg-muted" />
      ) : q.error ? (
        <p role="alert" className="text-brand-red">
          {rpcErrorMessage(q.error)}
        </p>
      ) : (
        <GameHistoryReport rows={q.data ?? []} admin {...(names ? { names } : {})} />
      )}
    </>
  );
}
