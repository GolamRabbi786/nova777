import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, RefreshCw, ChevronDown, ChevronUp } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { usePlayerNames } from "@/lib/admin";
import { BRAND, formatCoins } from "@/lib/brand";
import { coinTotals, periodStart, transactionLabels, type CoinRow } from "@/lib/history-report";
import { rpcErrorMessage } from "@/lib/history";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/admin/ui";
export const Route = createFileRoute("/admin/turnover")({
  head: () => ({
    meta: [
      { title: `Coin Turnover — ${BRAND.name} Admin` },
      {
        name: "description",
        content: "Player-wise virtual coin deposits, withdrawal holds, refunds and total movement.",
      },
      { property: "og:title", content: `Coin Turnover — ${BRAND.name} Admin` },
      {
        property: "og:description",
        content:
          "Virtual coin movement and player ledger summaries, separate from unavailable wager turnover.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: TurnoverPage,
});
function TurnoverPage() {
  const [days, setDays] = useState(7);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const since = useMemo(() => periodStart(days), [days]);
  const q = useQuery({
    queryKey: ["admin-turnover", since],
    queryFn: async () => {
      const rows: CoinRow[] = [];
      for (let offset = 0; ; offset += 500) {
        const { data, error } = await supabase
          .from("coin_transactions")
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
  const totals = coinTotals(q.data ?? []);
  const players = [...new Set((q.data ?? []).map((r) => r.user_id))]
    .map((id) => ({
      id,
      name: names?.get(id) ?? id,
      rows: (q.data ?? []).filter((r) => r.user_id === id),
    }))
    .filter((p) => `${p.name} ${p.id}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => coinTotals(b.rows).movement - coinTotals(a.rows).movement);
  return (
    <>
      <PageHeader
        title="Coin turnover"
        subtitle="Virtual wallet movement · not wagering turnover"
        actions={
          <Button
            variant="soft"
            size="icon"
            aria-label="Refresh turnover"
            onClick={() => void q.refetch()}
          >
            <RefreshCw />
          </Button>
        }
      />
      <div className="mb-5 flex flex-wrap gap-2">
        {[1, 7, 30, 90].map((d) => (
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
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Virtual deposits", value: totals.deposits },
          { label: "Withdrawal holds", value: totals.holds },
          { label: "Refunded coins", value: totals.refunds },
          { label: "Total coin movement", value: totals.movement },
        ].map((item) => (
          <div key={item.label} className="min-w-0 rounded-xl border border-border bg-card p-4 shadow-card">
            <p className="text-xs text-muted-foreground">{item.label}</p>
            <p className="mt-2 break-all text-xl font-bold text-info">{formatCoins(item.value)}</p>
          </div>
        ))}
      </div>
      <p className="my-4 text-xs leading-relaxed text-muted-foreground">
        Coin movement = all credits + absolute debits, including bonuses and refunds. Withdrawal
        holds are not cash payouts. Game wager turnover, round count and win/loss are unavailable in
        demo mode.
      </p>
      <label className="mb-5 flex h-10 max-w-md items-center gap-2 rounded-lg border border-border px-3">
        <Search className="size-4 text-muted-foreground" />
        <input
          aria-label="Search players"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Player name or ID"
          className="min-w-0 flex-1 bg-transparent text-sm outline-none"
        />
      </label>
      {q.isLoading ? (
        <div className="h-40 animate-pulse bg-muted" />
      ) : q.error ? (
        <p role="alert" className="text-brand-red">
          {rpcErrorMessage(q.error)}
        </p>
      ) : !players.length ? (
        <p className="py-12 text-center text-muted-foreground">No player records in this period</p>
      ) : (
        <div className="space-y-3">
          {players.map((player) => {
            const t = coinTotals(player.rows);
            return (
              <article key={player.id} className="rounded-lg border border-border bg-card p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="break-words font-semibold">{player.name}</h2>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {player.rows.length} records · latest recorded balance{" "}
                      {formatCoins(player.rows[0]?.balance_after)}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Details for ${player.name}`}
                    aria-expanded={open === player.id}
                    onClick={() => setOpen(open === player.id ? null : player.id)}
                  >
                    {open === player.id ? <ChevronUp /> : <ChevronDown />}
                  </Button>
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 md:grid-cols-4">
                  {[
                    { label: "Deposits", value: t.deposits },
                    { label: "Held", value: t.holds },
                    { label: "Refunded", value: t.refunds },
                    { label: "Coin movement", value: t.movement },
                    { label: "All credits", value: t.credited },
                    { label: "All debits", value: t.debited },
                    { label: "Net movement", value: t.net },
                  ].map((item) => (
                    <div key={item.label}>
                      <dt className="text-[11px] text-muted-foreground">{item.label}</dt>
                      <dd className="mt-1 break-all text-sm font-semibold tabular-nums">
                        {formatCoins(item.value)}
                      </dd>
                    </div>
                  ))}
                </dl>
                {open === player.id && (
                  <ul className="mt-4 max-h-80 overflow-auto border-t border-border">
                    {player.rows.map((r) => (
                      <li
                        key={r.id}
                        className="flex justify-between gap-3 border-b border-border py-3 text-xs"
                      >
                        <div className="min-w-0">
                          <p>{transactionLabels[r.kind] ?? r.kind}</p>
                          <p className="mt-1 text-muted-foreground">
                            {new Date(r.created_at).toLocaleString()}
                          </p>
                          <p className="mt-1 break-words text-muted-foreground">{r.note}</p>
                        </div>
                        <span className="shrink-0 font-semibold">
                          {r.amount > 0 ? "+" : ""}
                          {formatCoins(r.amount)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
