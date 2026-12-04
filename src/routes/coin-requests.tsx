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
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { MemberLayout, EmptyState, SectionTitle } from "@/components/site/MemberLayout";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { BRAND, QUICK_AMOUNTS, formatCoins } from "@/lib/brand";
import { coinRequestAmountError, type CoinRequestStatus } from "@/lib/coin-requests";
import { rpcErrorMessage } from "@/lib/history";
import { useSiteSettings } from "@/lib/site-settings";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/coin-requests")({
  head: () => ({
    meta: [
      { title: `Virtual Coin Requests — ${BRAND.name}` },
      {
        name: "description",
        content: "Request free virtual coins and follow the admin review status.",
      },
      { property: "og:title", content: `Virtual Coin Requests — ${BRAND.name}` },
      {
        property: "og:description",
        content: "Request free virtual coins and follow the admin review status.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CoinRequestsPage,
});

const statusStyle: Record<CoinRequestStatus, string> = {
  pending: "bg-gold/15 text-peach-foreground",
  approved: "bg-success/10 text-success",
  rejected: "bg-brand-red/10 text-brand-red",
};

function CoinRequestsPage() {
  const { user, refreshProfile } = useAuth();
  const qc = useQueryClient();
  const settings = useSiteSettings();
  const min = Number(settings.topup_min);
  const max = Number(settings.topup_max);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const requests = useQuery({
    queryKey: ["coin-requests", user?.id],
    enabled: !!user,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("coin_requests")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data ?? [];
    },
  });

  const rows = requests.data ?? [];
  const pending = rows.find((row) => row.status === "pending");
  const numericAmount = Number(amount || 0);
  const error = coinRequestAmountError(numericAmount, min, max, !!pending);

  async function submit() {
    if (error) {
      toast.error(error);
      return;
    }
    setBusy(true);
    const { error: rpcError } = await supabase.rpc("request_virtual_coins", {
      _amount: numericAmount,
      _note: note.trim(),
    });
    setBusy(false);
    if (rpcError) {
      toast.error(rpcErrorMessage(rpcError));
      return;
    }
    toast.success("Virtual coin request sent for admin review");
    setAmount("");
    setNote("");
    await qc.invalidateQueries({ queryKey: ["coin-requests", user?.id] });
  }

  async function refresh() {
    await Promise.all([requests.refetch(), refreshProfile()]);
  }

  return (
    <MemberLayout
      title="Coin Requests"
      right={
        <button onClick={() => void refresh()} aria-label="Refresh coin requests">
          <RefreshCw className={cn("size-5", requests.isRefetching && "animate-spin")} />
        </button>
      }
    >
      <div className="space-y-4 p-4">
        <div className="flex items-start gap-2 rounded-xl bg-info/10 p-3 text-xs leading-relaxed text-info">
          <Info className="mt-0.5 size-4 shrink-0" />
          These are free virtual coins only. No money, payment or cash withdrawal is involved.
        </div>

        {pending && (
          <section className="rounded-2xl border border-gold/40 bg-gold/10 p-4">
            <div className="flex items-center gap-3">
              <Clock3 className="size-6 text-peach-foreground" />
              <div>
                <p className="font-semibold">Request waiting for review</p>
                <p className="text-sm text-muted-foreground">
                  {formatCoins(pending.amount)} coins · sent{" "}
                  {new Date(pending.created_at).toLocaleString()}
                </p>
              </div>
            </div>
          </section>
        )}

        <section className="rounded-2xl bg-card p-4 shadow-sm">
          <SectionTitle>Request virtual coins</SectionTitle>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Amount
            <span className="mt-2 flex h-12 items-center gap-2 rounded-xl border border-border px-4 focus-within:border-primary">
              <Coins className="size-4 text-muted-foreground" />
              <input
                inputMode="numeric"
                value={amount}
                onChange={(event) => setAmount(event.target.value.replace(/\D/g, "").slice(0, 8))}
                placeholder="Enter coin amount"
                disabled={!!pending || busy}
                className="flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground disabled:opacity-50"
              />
            </span>
          </label>
          <p className="mt-2 text-xs text-muted-foreground">
            Allowed range: {min.toLocaleString()} – {max.toLocaleString()} coins
          </p>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {QUICK_AMOUNTS.filter((value) => value >= min && value <= max).map((value) => (
              <button
                key={value}
                onClick={() => setAmount(String(value))}
                disabled={!!pending || busy}
                className={cn(
                  "rounded-xl border py-2.5 text-sm disabled:opacity-50",
                  numericAmount === value
                    ? "border-brand-red bg-brand-red/5 text-brand-red"
                    : "border-border",
                )}
              >
                {value.toLocaleString()}
              </button>
            ))}
          </div>
          <label className="mt-4 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Note for admin <span className="font-normal normal-case">(optional)</span>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value.slice(0, 200))}
              placeholder="Add a short note"
              disabled={!!pending || busy}
              className="mt-2 min-h-20 w-full resize-none rounded-xl border border-border bg-transparent p-3 text-sm font-normal normal-case text-foreground outline-none placeholder:text-muted-foreground focus:border-primary disabled:opacity-50"
              maxLength={200}
            />
          </label>
          <div className="mt-1 text-right text-[11px] text-muted-foreground">{note.length}/200</div>
          <Button
            variant="brand"
            size="xl"
            className="mt-3 w-full rounded-full"
            disabled={!!pending || busy || !amount}
            onClick={submit}
          >
            <Send />
            {busy ? "Sending request…" : pending ? "Waiting for admin review" : "Send for approval"}
          </Button>
        </section>

        <section className="overflow-hidden rounded-2xl bg-card shadow-sm">
          <div className="p-4 pb-0">
            <SectionTitle
              right={
                <Link
                  to="/transactions"
                  search={{ tab: "all" }}
                  className="flex items-center gap-1 text-xs font-normal text-info"
                >
                  <ReceiptText className="size-4" /> Transactions
                </Link>
              }
            >
              Request status
            </SectionTitle>
          </div>
          {requests.isLoading ? (
            <div className="m-4 h-36 animate-pulse rounded-xl bg-muted" />
          ) : requests.error ? (
            <p role="alert" className="p-6 text-center text-sm text-brand-red">
              {rpcErrorMessage(requests.error)}
            </p>
          ) : rows.length === 0 ? (
            <EmptyState text="No requests yet" />
          ) : (
            <ul className="divide-y divide-border">
              {rows.map((row) => {
                const status = row.status as CoinRequestStatus;
                return (
                  <li key={row.id} className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex gap-3">
                        {status === "approved" ? (
                          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" />
                        ) : status === "rejected" ? (
                          <XCircle className="mt-0.5 size-5 shrink-0 text-brand-red" />
                        ) : (
                          <Clock3 className="mt-0.5 size-5 shrink-0 text-peach-foreground" />
                        )}
                        <div>
                          <p className="font-semibold">{formatCoins(row.amount)} virtual coins</p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {new Date(row.created_at).toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize",
                          statusStyle[status] ?? statusStyle.pending,
                        )}
                      >
                        {row.status}
                      </span>
                    </div>
                    {row.note && (
                      <p className="mt-3 rounded-lg bg-muted p-2.5 text-xs text-muted-foreground">
                        Your note: {row.note}
                      </p>
                    )}
                    {row.admin_note && (
                      <p className="mt-2 rounded-lg bg-info/10 p-2.5 text-xs text-info">
                        Admin: {row.admin_note}
                      </p>
                    )}
                    {row.reviewed_at && (
                      <p className="mt-2 text-[11px] text-muted-foreground">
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
