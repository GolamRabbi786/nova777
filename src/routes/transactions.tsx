import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { MemberLayout, EmptyState } from "@/components/site/MemberLayout";
import { isWithdrawalTransaction } from "@/lib/coin-withdrawals";
import { useCoinHistory } from "@/lib/history";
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
        content: "Every virtual coin top-up, bonus, withdrawal hold and refund.",
      },
      { property: "og:title", content: `Transaction History — ${BRAND.name}` },
      {
        property: "og:description",
        content: "Every virtual coin top-up, bonus, withdrawal hold and refund.",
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

const kindLabel: Record<string, string> = {
  welcome: "Welcome bonus",
  topup: "Coin top-up",
  checkin: "Daily sign-in",
  promo: "Promo code",
  request: "Approved coin request",
  withdraw_request: "Virtual withdrawal hold",
  withdraw_refund: "Withdrawal refund",
};

function TransactionsPage() {
  const { tab = "all" } = Route.useSearch();
  const navigate = useNavigate({ from: "/transactions" });
  const { data, isLoading } = useCoinHistory();
  const rows = (data ?? []).filter((r) =>
    tab === "all"
      ? true
      : tab === "topup"
        ? r.kind === "topup"
        : tab === "bonus"
          ? r.kind !== "topup" && !isWithdrawalTransaction(r.kind)
          : isWithdrawalTransaction(r.kind),
  );

  return (
    <MemberLayout title="Transaction History">
      <div className="sticky top-14 z-20 flex border-b border-border bg-card">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => navigate({ search: { tab: t.key } })}
            className={cn(
              "flex-1 py-3 text-sm",
              tab === t.key ? "border-b-2 border-info text-info" : "text-foreground",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      {isLoading ? (
        <div className="m-4 h-32 animate-pulse rounded-xl bg-card" />
      ) : rows.length === 0 ? (
        <EmptyState text="No transactions" />
      ) : (
        <ul className="divide-y divide-border bg-card">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center justify-between px-4 py-3">
              <div>
                <p className="font-medium">{kindLabel[r.kind] ?? r.kind}</p>
                <p className="text-xs text-muted-foreground">
                  {new Date(r.created_at).toLocaleString()}{" "}
                  {r.kind === "promo" && r.note ? `· ${r.note}` : ""}
                </p>
              </div>
              <div className="text-right">
                <p
                  className={cn("font-semibold", r.amount < 0 ? "text-brand-red" : "text-success")}
                >
                  {r.amount > 0 ? "+" : ""}
                  {formatCoins(r.amount)}
                </p>
                <p className="text-xs text-muted-foreground">Bal {formatCoins(r.balance_after)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </MemberLayout>
  );
}
