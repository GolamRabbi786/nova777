import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, ChevronDown, ChevronUp, RefreshCw } from "lucide-react";
import { MemberLayout, EmptyState } from "@/components/site/MemberLayout";
import { Button } from "@/components/ui/button";
import { useCoinHistory, rpcErrorMessage } from "@/lib/history";
import { coinTotals, transactionInTab, transactionLabels, periodStart } from "@/lib/history-report";
import { BRAND, formatCoins } from "@/lib/brand";
import { cn } from "@/lib/utils";
type Tab = "all" | "topup" | "bonus" | "withdraw";
type TxSearch = { tab?: Tab };
export const Route = createFileRoute("/transactions")({
  validateSearch: (s: Record<string, unknown>): TxSearch => {
    const t = s["tab"];
    return t === "all" || t === "topup" || t === "bonus" || t === "withdraw" ? { tab: t } : {};
  },
  head: () => ({
    meta: [
      { title: `Transaction History — ${BRAND.name}` },
      {
        name: "description",
        content: "Detailed virtual coin deposits, withdrawal holds, refunds and wallet totals.",
      },
      { property: "og:title", content: `Transaction History — ${BRAND.name}` },
      {
        property: "og:description",
        content: "Your virtual coin movements, references and balance records.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TransactionsPage,
});
const tabs: { key: Tab; label: string }[] = [
  { key: "all", label: "All" },
  { key: "topup", label: "Deposit" },
  { key: "bonus", label: "Bonus" },
  { key: "withdraw", label: "Withdrawal" },
];
function TransactionsPage() {
  const { tab = "all" } = Route.useSearch();
  const navigate = useNavigate({ from: "/transactions" });
  const [days, setDays] = useState(30);
  const [open, setOpen] = useState<string | null>(null);
  const since = useMemo(() => periodStart(days), [days]);
  const q = useCoinHistory(since);
  const rows = (q.data ?? []).filter((r) => transactionInTab(r, tab));
  const totals = coinTotals(rows);
  return (
    <MemberLayout
      title="Transaction History"
      right={
        <Button
          variant="ghost"
          size="icon"
          aria-label="Refresh transactions"
          onClick={() => void q.refetch()}
        >
          <RefreshCw className="size-4" />
        </Button>
      }
    >
      <div className="sticky top-14 z-20 flex border-b border-border bg-card">
        {tabs.map((t) => (
          <Button
            key={t.key}
            variant="ghost"
            className={cn(
              "h-12 min-w-0 flex-1 rounded-none px-1 text-sm",
              tab === t.key && "border-b-2 border-info text-info",
            )}
            onClick={() => void navigate({ search: { tab: t.key } })}
          >
            {t.label}
          </Button>
        ))}
      </div>
      <div className="space-y-5 p-4">
        <div className="flex gap-2">
          {[1, 7, 30, 90].map((d) => (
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
        <div className="grid grid-cols-2 gap-x-5 gap-y-4 border-y border-border py-4">
          <div>
            <p className="text-xs text-muted-foreground">Coins in</p>
            <p className="mt-1 break-all text-xl font-bold text-success">
              +{formatCoins(totals.credited)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Coins out / held</p>
            <p className="mt-1 break-all text-xl font-bold text-brand-red">
              −{formatCoins(totals.debited)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Net movement</p>
            <p className="mt-1 break-all font-semibold">{formatCoins(totals.net)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Records</p>
            <p className="mt-1 font-semibold">{rows.length}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
          <Link to="/coin-requests" className="text-info">
            Deposit request status →
          </Link>
          <Link to="/withdrawal" className="text-info">
            Withdrawal request status →
          </Link>
        </div>
        {q.isLoading ? (
          <div className="h-40 animate-pulse bg-muted" />
        ) : q.error ? (
          <p role="alert" className="text-brand-red">
            {rpcErrorMessage(q.error)}
          </p>
        ) : !rows.length ? (
          <EmptyState text="No transactions" />
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((r) => (
              <li key={r.id}>
                <Button
                  variant="ghost"
                  className="h-auto w-full items-start justify-between gap-3 whitespace-normal rounded-none px-0 py-4 text-left"
                  onClick={() => setOpen(open === r.id ? null : r.id)}
                  aria-expanded={open === r.id}
                >
                  <span
                    className={cn(
                      "mt-1 flex size-8 shrink-0 items-center justify-center rounded-full",
                      r.amount < 0
                        ? "bg-brand-red/10 text-brand-red"
                        : "bg-success/10 text-success",
                    )}
                  >
                    {r.amount < 0 ? (
                      <ArrowUpRight className="size-4" />
                    ) : (
                      <ArrowDownLeft className="size-4" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">
                      {transactionLabels[r.kind] ?? r.kind}
                    </span>
                    <span className="mt-1 block text-[11px] font-normal text-muted-foreground">
                      {new Date(r.created_at).toLocaleString()}
                    </span>
                    <span className="mt-1 block text-[10px] font-normal text-muted-foreground">
                      {r.kind === "withdraw_request"
                        ? "Held for review"
                        : r.kind === "withdraw_refund"
                          ? "Refund completed"
                          : "Recorded"}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span
                      className={cn(
                        "block font-semibold",
                        r.amount < 0 ? "text-brand-red" : "text-success",
                      )}
                    >
                      {r.amount > 0 ? "+" : ""}
                      {formatCoins(r.amount)}
                    </span>
                    <span className="mt-1 block text-[11px] font-normal text-muted-foreground">
                      Bal {formatCoins(r.balance_after)}
                    </span>
                    {open === r.id ? (
                      <ChevronUp className="ml-auto mt-1 size-3" />
                    ) : (
                      <ChevronDown className="ml-auto mt-1 size-3" />
                    )}
                  </span>
                </Button>
                {open === r.id && (
                  <dl className="mb-4 space-y-2 border-l-2 border-info bg-muted/40 p-3 text-xs">
                    <div>
                      <dt className="text-muted-foreground">Reference</dt>
                      <dd className="mt-1 break-all font-mono">{r.id}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Note</dt>
                      <dd className="mt-1 break-words">{r.note || "No note"}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Currency</dt>
                      <dd className="mt-1">Virtual coins · no cash value</dd>
                    </div>
                  </dl>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </MemberLayout>
  );
}
