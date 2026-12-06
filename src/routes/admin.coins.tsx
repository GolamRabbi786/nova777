import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { transactionLabels } from "@/lib/history-report";
import { BRAND, formatCoins } from "@/lib/brand";
import { usePlayerNames } from "@/lib/admin";
import { Button } from "@/components/ui/button";
import { Badge, Empty, PageHeader, Pager, Panel, shortDate } from "@/components/admin/ui";

export const Route = createFileRoute("/admin/coins")({
  head: () => ({
    meta: [
      { title: `Coin History — ${BRAND.name} Admin` },
      { name: "description", content: "Every coin added or removed across all players." },
      { property: "og:title", content: `Coin History — ${BRAND.name} Admin` },
      { property: "og:description", content: "Every coin added or removed across all players." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: CoinsPage,
});

const KINDS = [
  { key: "", label: "All" },
  { key: "welcome", label: "Welcome" },
  { key: "topup", label: "Top-up" },
  { key: "checkin", label: "Sign-in" },
  { key: "promo", label: "Promo" },
  { key: "request", label: "Requests" },
  { key: "admin", label: "Admin" },
  { key: "withdraw_request", label: "Withdrawal holds" },
  { key: "withdraw_refund", label: "Refunds" },
];
const PAGE = 40;

function CoinsPage() {
  const [kind, setKind] = useState("");
  const [page, setPage] = useState(0);
  const q = useQuery({
    queryKey: ["admin-coins", kind, page],
    queryFn: async () => {
      let query = supabase
        .from("coin_transactions")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false })
        .range(page * PAGE, page * PAGE + PAGE - 1);
      if (kind) query = query.eq("kind", kind);
      const { data, error, count } = await query;
      if (error) throw error;
      return { rows: data ?? [], count: count ?? 0 };
    },
  });
  const names = usePlayerNames((q.data?.rows ?? []).map((r) => r.user_id));
  const pages = Math.max(1, Math.ceil((q.data?.count ?? 0) / PAGE));

  return (
    <>
      <PageHeader title="Coin History" subtitle={`${q.data?.count ?? 0} records`} />
      <Panel>
        <div className="mb-4 flex flex-wrap gap-1.5">
          {KINDS.map((k) => (
            <Button
              key={k.key}
              size="sm"
              variant={kind === k.key ? "hero" : "soft"}
              onClick={() => {
                setKind(k.key);
                setPage(0);
              }}
            >
              {k.label}
            </Button>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-sm">
            <thead className="text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr className="border-b border-border">
                <th className="py-2 pr-3">Time</th>
                <th className="py-2 pr-3">Player</th>
                <th className="py-2 pr-3">Type</th>
                <th className="py-2 pr-3">Note</th>
                <th className="py-2 pr-3 text-right">Amount</th>
                <th className="py-2 text-right">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(q.data?.rows ?? []).map((r) => (
                <tr key={r.id}>
                  <td className="py-2 pr-3 text-xs text-muted-foreground">
                    {shortDate(r.created_at)}
                  </td>
                  <td className="py-2 pr-3">{names?.get(r.user_id) ?? "…"}</td>
                  <td className="py-2 pr-3">
                    <Badge tone={r.kind === "admin" ? "gold" : "info"}>
                      {transactionLabels[r.kind] ?? r.kind}
                    </Badge>
                  </td>
                  <td className="max-w-48 truncate py-2 pr-3 text-muted-foreground">{r.note}</td>
                  <td
                    className={`py-2 pr-3 text-right tabular-nums ${Number(r.amount) >= 0 ? "text-success" : "text-brand-red"}`}
                  >
                    {Number(r.amount) >= 0 ? "+" : ""}
                    {formatCoins(r.amount)}
                  </td>
                  <td className="py-2 text-right tabular-nums">{formatCoins(r.balance_after)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {q.data && q.data.rows.length === 0 && <Empty text="No records" />}
        </div>
        <Pager page={page} pages={pages} setPage={setPage} />
      </Panel>
    </>
  );
}
