import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ReceiptText, RefreshCw, Wallet } from "lucide-react";
import { MemberLayout } from "@/components/site/MemberLayout";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { BRAND, formatCoins } from "@/lib/brand";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/withdrawal")({
  head: () => ({
    meta: [
      { title: `Withdrawal — ${BRAND.name}` },
      { name: "description", content: "Check your coin wallet balance." },
      { property: "og:title", content: `Withdrawal — ${BRAND.name}` },
      { property: "og:description", content: "Check your coin wallet balance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: WithdrawalPage,
});

function WithdrawalPage() {
  const { profile, refreshProfile } = useAuth();
  const [spin, setSpin] = useState(false);

  return (
    <MemberLayout
      title="Withdrawal"
      right={
        <Link to="/transactions" search={{ tab: "withdraw" }} aria-label="Withdrawal records">
          <ReceiptText className="size-6" />
        </Link>
      }
    >
      <div className="bg-card">
        <div className="flex border-b border-border">
          <span className="flex-1 border-b-2 border-brand-red py-3 text-center font-semibold text-brand-red">
            Coin Wallet
          </span>
        </div>
        <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
          <div className="relative flex h-32 w-52 items-center justify-center rounded-2xl bg-muted shadow-inner">
            <Wallet className="size-14 text-muted-foreground/50" />
          </div>
          <p className="text-lg text-muted-foreground">Cash withdrawal is not available</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            Coins on {BRAND.name} are virtual play credits. They are free to claim and cannot be
            exchanged for money.
          </p>
        </div>
        <div className="space-y-1 border-t border-border px-6 py-5 text-sm">
          <p className="text-muted-foreground">Withdrawal time: not applicable</p>
          <p>Main Wallet: 🪙 {formatCoins(profile?.coins)}</p>
          <p>Available Amount: 🪙 {formatCoins(profile?.coins)}</p>
          <div className="flex justify-center pt-4">
            <Button
              variant="soft"
              className="bg-info/10 text-info"
              onClick={async () => {
                setSpin(true);
                await refreshProfile();
                setTimeout(() => setSpin(false), 500);
              }}
            >
              <RefreshCw className={cn(spin && "animate-spin")} /> Refresh Balance
            </Button>
          </div>
          <div className="flex justify-center pt-2">
            <Button asChild variant="brand" className="rounded-full px-8">
              <Link to="/">Play games</Link>
            </Button>
          </div>
        </div>
      </div>
    </MemberLayout>
  );
}
