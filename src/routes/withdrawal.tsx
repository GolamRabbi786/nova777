import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Clock3,
  Coins,
  Info,
  ReceiptText,
  RefreshCw,
  Send,
  Wallet,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { MemberLayout, EmptyState, SectionTitle } from "@/components/site/MemberLayout";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { BRAND, QUICK_AMOUNTS, formatCoins } from "@/lib/brand";
import { withdrawalAmountError } from "@/lib/coin-withdrawals";
import { rpcErrorMessage } from "@/lib/history";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/withdrawal")({
  head: () => ({
    meta: [
      { title: `Virtual Withdrawals — ${BRAND.name}` },
      {
        name: "description",
        content:
          "Request virtual coin withdrawal and track admin approval, rejection and refunds. No cash payouts.",
      },
      { property: "og:title", content: `Virtual Withdrawals — ${BRAND.name}` },
      {
        property: "og:description",
        content: "Track virtual coin withdrawal requests and admin reviews. No real-money payouts.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: WithdrawalPage,
});

function WithdrawalPage() {
  const { user, profile, refreshProfile } = useAuth();
  const qc = useQueryClient();
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("all");
  const balance = Number(profile?.coins ?? 0);
  const requests = useQuery({
    queryKey: ["withdrawal-requests", user?.id],
    enabled: !!user,
    refetchInterval: 30_000,
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("coin_withdraw_requests")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      await refreshProfile();
      return data ?? [];
    },
  });
  const pending = requests.data?.find((row) => row.status === "pending");
  const numericAmount = Number(amount);
  const error = withdrawalAmountError(numericAmount, balance, !!pending);
  const rows = (requests.data ?? []).filter((row) => filter === "all" || row.status === filter);

  async function refresh() {
    await Promise.all([
      requests.refetch(),
      refreshProfile(),
      qc.invalidateQueries({ queryKey: ["coin-history"] }),
    ]);
  }

  async function submit() {
    if (error) {
      toast.error(error);
      return;
    }
    setBusy(true);
    try {
      const { error: rpcError } = await supabase.rpc("request_virtual_coin_withdrawal", {
        _amount: numericAmount,
        _note: note.trim(),
      });
      if (rpcError) throw rpcError;
      setAmount("");
      setNote("");
      toast.success("Withdrawal request sent. Virtual coins are now held.");
      await refresh();
    } catch (e) {
      toast.error(rpcErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <MemberLayout
      title="Virtual Withdrawal"
      right={
        <Button
          variant="ghost"
          size="icon"
          aria-label="Refresh withdrawals"
          onClick={() => void refresh()}
        >
          <RefreshCw className={cn("size-5", requests.isRefetching && "animate-spin")} />
        </Button>
      }
    >
      <div className="space-y-6 px-4 py-5">
        <div className="flex items-start gap-2 border-b border-border pb-4 text-xs leading-relaxed text-info">
          <Info className="mt-0.5 size-4 shrink-0" />
          <p>
            Virtual coins only. No cash, payment verification or money transfer. Approved coins
            leave your virtual wallet; rejected requests receive a full refund.
          </p>
        </div>
        <section className="grid grid-cols-2 gap-4 border-b border-border pb-5">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
              <Wallet className="size-4" /> Available balance
            </div>
            <p data-testid="withdrawal-balance" className="break-all text-xl font-semibold">
              {formatCoins(balance)}
            </p>
          </div>
          <div className="border-l border-border pl-4">
            <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
              <Clock3 className="size-4" /> Held coins
            </div>
            <p className="break-all text-xl font-semibold text-peach-foreground">
              {formatCoins(pending?.amount)}
            </p>
          </div>
        </section>
        {pending && (
          <div className="flex items-start gap-3 border-l-2 border-gold bg-gold/10 p-3">
            <Clock3 className="mt-1 size-5 shrink-0 text-peach-foreground" />
            <div>
              <p className="font-semibold">Waiting for admin review</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {formatCoins(pending.amount)} coins held ·{" "}
                {new Date(pending.created_at).toLocaleString()}
              </p>
            </div>
          </div>
        )}
        <section>
          <SectionTitle>Request virtual withdrawal</SectionTitle>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
            className="space-y-4"
          >
            <label className="block text-sm font-medium">
              Coin amount
              <span className="mt-2 flex h-12 items-center gap-2 rounded-lg border border-border px-3 focus-within:border-primary">
                <Coins className="size-4 shrink-0 text-muted-foreground" />
                <input
                  aria-label="Coin amount"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (/^\d{0,12}(\.\d{0,2})?$/.test(value)) setAmount(value);
                  }}
                  placeholder="Enter virtual coins"
                  disabled={!!pending || busy}
                  className="min-w-0 flex-1 bg-transparent text-base outline-none disabled:opacity-50"
                />
              </span>
            </label>
            <div className="grid grid-cols-4 gap-2">
              {QUICK_AMOUNTS.filter((v) => v <= balance)
                .slice(0, 4)
                .map((v) => (
                  <Button
                    key={v}
                    type="button"
                    variant={numericAmount === v ? "brand" : "outline"}
                    disabled={!!pending || busy}
                    onClick={() => setAmount(String(v))}
                  >
                    {v.toLocaleString()}
                  </Button>
                ))}
            </div>
            <label className="block text-sm font-medium">
              Note for admin <span className="font-normal text-muted-foreground">(optional)</span>
              <textarea
                aria-label="Note for admin"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={200}
                disabled={!!pending || busy}
                placeholder="Add a short note"
                className="mt-2 min-h-20 w-full resize-none rounded-lg border border-border bg-transparent p-3 text-sm outline-none focus:border-primary"
              />
            </label>
            {amount && error && !pending && (
              <p role="alert" className="text-xs text-brand-red">
                {error}
              </p>
            )}
            <Button
              type="submit"
              variant="brand"
              size="xl"
              className="w-full"
              disabled={!!error || busy || requests.isLoading || !!requests.error || !profile}
            >
              <Send />
              {busy
                ? "Sending request…"
                : pending
                  ? "Waiting for admin review"
                  : "Send withdrawal request"}
            </Button>
            <p className="text-xs text-muted-foreground">
              Coins are held immediately. Rejection returns the full amount.
            </p>
          </form>
        </section>
        <section className="border-t border-border pt-5">
          <SectionTitle
            right={
              <Link
                to="/transactions"
                search={{ tab: "withdraw" }}
                className="flex items-center gap-1 text-xs text-info"
              >
                <ReceiptText className="size-4" /> Transactions
              </Link>
            }
          >
            Status history
          </SectionTitle>
          <div className="mb-3 flex flex-wrap gap-1">
            {["all", "pending", "approved", "rejected"].map((s) => (
              <Button
                key={s}
                size="sm"
                variant={filter === s ? "brand" : "ghost"}
                onClick={() => setFilter(s)}
                className="capitalize"
              >
                {s}
              </Button>
            ))}
          </div>
          {requests.isLoading ? (
            <div className="h-32 animate-pulse bg-muted" />
          ) : requests.error ? (
            <p role="alert" className="text-sm text-brand-red">
              {rpcErrorMessage(requests.error)}
            </p>
          ) : !rows.length ? (
            <EmptyState text="No withdrawal requests" />
          ) : (
            <ul className="divide-y divide-border">
              {rows.map((row) => {
                const tone =
                  row.status === "approved"
                    ? "text-success"
                    : row.status === "rejected"
                      ? "text-brand-red"
                      : "text-peach-foreground";
                const Icon =
                  row.status === "approved"
                    ? CheckCircle2
                    : row.status === "rejected"
                      ? XCircle
                      : Clock3;
                return (
                  <li key={row.id} className="py-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 gap-2">
                        <Icon className={cn("mt-0.5 size-5 shrink-0", tone)} />
                        <div>
                          <p className="break-words font-semibold">
                            {formatCoins(row.amount)} virtual coins
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {new Date(row.created_at).toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <span className={cn("shrink-0 text-xs font-semibold capitalize", tone)}>
                        {row.status}
                      </span>
                    </div>
                    {row.note && (
                      <p className="mt-2 break-words text-xs text-muted-foreground">
                        Your note: {row.note}
                      </p>
                    )}
                    {row.admin_note && (
                      <p className="mt-2 break-words text-xs text-info">Admin: {row.admin_note}</p>
                    )}
                    <p className="mt-2 text-xs text-muted-foreground">
                      {row.status === "rejected"
                        ? "Held coins refunded"
                        : row.status === "approved"
                          ? "Virtual withdrawal finalized · no cash payout"
                          : "Coins held until review"}
                    </p>
                    {row.reviewed_at && (
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        Reviewed {new Date(row.reviewed_at).toLocaleString()}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </MemberLayout>
  );
}
