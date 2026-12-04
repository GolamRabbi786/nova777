import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  CalendarCheck,
  ClipboardCheck,
  Coins,
  Flame,
  Headphones,
  Info,
  ReceiptText,
  TicketPercent,
} from "lucide-react";
import { toast } from "sonner";
import { MemberLayout, SectionTitle } from "@/components/site/MemberLayout";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { BRAND, QUICK_AMOUNTS, formatCoins } from "@/lib/brand";
import { rpcErrorMessage } from "@/lib/history";
import { useSiteSettings } from "@/lib/site-settings";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/deposit")({
  head: () => ({
    meta: [
      { title: `Top up coins — ${BRAND.name}` },
      { name: "description", content: "Add free virtual coins to your wallet in one tap." },
      { property: "og:title", content: `Top up coins — ${BRAND.name}` },
      { property: "og:description", content: "Add free virtual coins to your wallet in one tap." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DepositPage,
});

const methods = [
  { key: "free", label: "FREE COIN TOP-UP", icon: Coins, cls: "bg-gradient-primary" },
  {
    key: "daily",
    label: "DAILY SIGN-IN BONUS",
    icon: CalendarCheck,
    cls: "bg-tile-blue",
    to: "/rewards" as const,
  },
  {
    key: "promo",
    label: "PROMO CODE",
    icon: TicketPercent,
    cls: "bg-tile-pink",
    to: "/rewards" as const,
  },
];

const channelDefs = [
  { key: "a", label: "Instant Coins", cap: Infinity },
  { key: "b", label: "Quick Coins", cap: 10000 },
  { key: "c", label: "Lucky Coins", cap: Infinity },
];

function DepositPage() {
  const { profile, refreshProfile } = useAuth();
  const qc = useQueryClient();
  const [channel, setChannel] = useState("a");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const settings = useSiteSettings();
  const min = Number(settings.topup_min);
  const max = Number(settings.topup_max);
  const channels = channelDefs.map((c) => ({
    ...c,
    limit: [min, Math.max(min, Math.min(max, c.cap))] as const,
  }));
  const ch = channels.find((c) => c.key === channel) ?? channels[0]!;
  const n = Number(amount || 0);
  const valid = Number.isFinite(n) && n >= ch.limit[0] && n <= ch.limit[1];

  async function confirm() {
    if (!valid) {
      toast.error(`Enter an amount between ${ch.limit[0]} and ${ch.limit[1].toLocaleString()}`);
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.rpc("claim_free_coins", { _amount: n });
    setBusy(false);
    if (error) {
      toast.error(rpcErrorMessage(error));
      return;
    }
    toast.success(`${formatCoins(n)} coins added! New balance: ${formatCoins(data)}`);
    setAmount("");
    await refreshProfile();
    qc.invalidateQueries({ queryKey: ["coin-history"] });
  }

  return (
    <MemberLayout
      title="Deposit"
      right={
        <>
          <Link to="/transactions" search={{ tab: "topup" }} aria-label="Top-up records">
            <ReceiptText className="size-6" />
          </Link>
          <Link to="/support" aria-label="Customer service">
            <Headphones className="size-6" />
          </Link>
        </>
      }
    >
      <div className="space-y-3 p-3 pb-40">
        <div className="flex items-start gap-2 rounded-xl bg-info/10 p-3 text-xs text-info">
          <Info className="mt-0.5 size-4 shrink-0" />
          Coins on {BRAND.name} are virtual and free. No real money is ever charged or paid out.
        </div>

        <Link
          to="/coin-requests"
          className="flex items-center gap-3 rounded-2xl bg-card p-4 shadow-sm ring-1 ring-border transition hover:ring-primary"
        >
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-tile-green text-primary-foreground">
            <ClipboardCheck className="size-5" />
          </span>
          <span className="flex-1">
            <span className="block font-semibold">Admin-approved coin request</span>
            <span className="mt-0.5 block text-xs text-muted-foreground">
              Request virtual coins and track pending, approved or rejected status.
            </span>
          </span>
        </Link>

        <section className="rounded-2xl bg-card p-4 shadow-sm">
          <SectionTitle>Deposit Method</SectionTitle>
          <div className="grid grid-cols-3 gap-2">
            {methods.map((m) => {
              const inner = (
                <>
                  <Flame className="absolute left-1 top-1 size-4 text-brand-red" />
                  <span
                    className={cn(
                      "flex size-12 items-center justify-center rounded-xl text-primary-foreground",
                      m.cls,
                    )}
                  >
                    <m.icon className="size-6" />
                  </span>
                  <span className="text-[11px] font-semibold leading-tight">{m.label}</span>
                </>
              );
              const cls = cn(
                "relative flex flex-col items-center gap-2 rounded-xl border p-3 text-center",
                m.key === "free" ? "border-brand-red bg-brand-red/5" : "border-border",
              );
              return m.to ? (
                <Link key={m.key} to={m.to} className={cls}>
                  {inner}
                </Link>
              ) : (
                <div key={m.key} className={cls}>
                  {inner}
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl bg-card p-4 shadow-sm">
          <SectionTitle>Payment Channel</SectionTitle>
          <div className="grid grid-cols-3 gap-2">
            {channels.map((c) => (
              <button
                key={c.key}
                onClick={() => setChannel(c.key)}
                className={cn(
                  "relative rounded-xl border p-2 text-center",
                  channel === c.key ? "border-brand-red bg-brand-red/5" : "border-border",
                )}
              >
                <Flame className="absolute left-1 top-1 size-4 text-brand-red" />
                <p className="text-sm font-bold italic">{c.label}</p>
                <p className="text-[10px] text-muted-foreground">
                  Limit: {c.limit[0]} - {c.limit[1].toLocaleString()}
                </p>
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-2xl bg-card p-4 shadow-sm">
          <SectionTitle>Deposit Amount</SectionTitle>
          <label className="flex h-12 items-center gap-2 rounded-xl border border-border px-4 focus-within:border-primary">
            <Coins className="size-4 text-muted-foreground" />
            <input
              inputMode="numeric"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="Please enter amount"
              className="flex-1 bg-transparent outline-none"
            />
          </label>
          <p className="mt-2 text-sm text-peach-foreground">
            Limit: {ch.limit[0]} - {ch.limit[1].toLocaleString()}
          </p>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {QUICK_AMOUNTS.filter((a) => a <= ch.limit[1]).map((a) => (
              <button
                key={a}
                onClick={() => setAmount(String(a))}
                className={cn(
                  "rounded-xl border py-3 text-base",
                  n === a ? "border-brand-red bg-brand-red/5 text-brand-red" : "border-border",
                )}
              >
                {a.toLocaleString()}
              </button>
            ))}
          </div>
        </section>
      </div>

      <div className="fixed inset-x-0 bottom-16 z-30 border-t border-border bg-card lg:bottom-0">
        <div className="mx-auto max-w-2xl px-4 py-3">
          <div className="grid grid-cols-3 text-center text-xs text-muted-foreground">
            <div>
              DEPOSIT
              <p className="text-base text-foreground">🪙 {n.toLocaleString()}</p>
            </div>
            <div className="border-x border-border">
              GET
              <p className="text-base text-foreground">🪙 {n.toLocaleString()}</p>
            </div>
            <div>
              BALANCE
              <p className="text-base text-foreground">{formatCoins(profile?.coins)}</p>
            </div>
          </div>
          <Button
            variant="brand"
            size="xl"
            className="mt-3 w-full rounded-full"
            disabled={!valid || busy}
            onClick={confirm}
          >
            {busy ? "Adding coins…" : "Confirm Deposit"}
          </Button>
          <p className="mt-1 text-center text-[11px] text-muted-foreground">
            Range per top-up: {min.toLocaleString()} – {max.toLocaleString()} coins
          </p>
        </div>
      </div>
    </MemberLayout>
  );
}
