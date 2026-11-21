import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CalendarCheck, Coins, Gift, TicketPercent, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { MemberLayout } from "@/components/site/MemberLayout";
import { PlayerCard } from "@/components/site/PlayerCard";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { BRAND, formatCoins } from "@/lib/brand";
import { rpcErrorMessage } from "@/lib/history";
import { useSiteSettings } from "@/lib/site-settings";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/rewards")({
  head: () => ({
    meta: [
      { title: `My Rewards — ${BRAND.name}` },
      { name: "description", content: "Daily sign-in bonus, promo codes and free coins." },
      { property: "og:title", content: `My Rewards — ${BRAND.name}` },
      { property: "og:description", content: "Daily sign-in bonus, promo codes and free coins." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RewardsPage,
});

function Tile({
  cls,
  icon: Icon,
  label,
  onClick,
  to,
}: {
  cls: string;
  icon: typeof Gift;
  label: string;
  onClick?: () => void;
  to?: "/deposit" | "/invite";
}) {
  const body = (
    <>
      <span className="absolute -right-6 -top-6 size-24 rounded-full bg-primary-foreground/10" />
      <span className="absolute -bottom-8 -left-4 size-20 rounded-full bg-primary-foreground/10" />
      <span className="flex size-16 items-center justify-center rounded-full bg-card text-foreground shadow">
        <Icon className="size-8" />
      </span>
      <span className="text-lg">{label}</span>
    </>
  );
  const className = cn(
    "relative flex h-36 flex-col items-center justify-center gap-3 overflow-hidden rounded-2xl text-primary-foreground shadow-card",
    cls,
  );
  return to ? (
    <Link to={to} className={className}>
      {body}
    </Link>
  ) : (
    <button onClick={onClick} className={className}>
      {body}
    </button>
  );
}

function RewardsPage() {
  const { profile, refreshProfile } = useAuth();
  const qc = useQueryClient();
  const [promoOpen, setPromoOpen] = useState(false);
  const base = Number(useSiteSettings().checkin_base);
  const [checkinOpen, setCheckinOpen] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const today = new Date().toISOString().slice(0, 10);
  const checkedToday = profile?.last_checkin === today;
  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  const streak = profile?.checkin_streak ?? 0;
  const effective = checkedToday || profile?.last_checkin === yesterday ? streak : 0;

  const after = async () => {
    await refreshProfile();
    qc.invalidateQueries({ queryKey: ["coin-history"] });
  };

  async function checkin() {
    setBusy(true);
    const { data, error } = await supabase.rpc("daily_checkin");
    setBusy(false);
    if (error) {
      toast.error(rpcErrorMessage(error));
      return;
    }
    const r = data as { bonus: number; streak: number };
    toast.success(`Day ${r.streak} sign-in: +${formatCoins(r.bonus)} coins!`);
    await after();
  }

  async function redeem() {
    if (!code.trim()) {
      toast.error("Enter a promo code");
      return;
    }
    setBusy(true);
    const { error } = await supabase.rpc("redeem_promo", { _code: code });
    setBusy(false);
    if (error) {
      toast.error(rpcErrorMessage(error));
      return;
    }
    toast.success("Promo code applied!");
    setCode("");
    setPromoOpen(false);
    await after();
  }

  return (
    <MemberLayout title="My Rewards" headerClassName="bg-gradient-rewards">
      <div className="relative">
        <div className="absolute inset-x-0 top-0 h-40 rounded-b-[40%] bg-gradient-rewards" />
        <div className="relative p-4">
          <PlayerCard variant="rewards" />
          <div className="mt-6 grid grid-cols-2 gap-4">
            <Tile cls="bg-tile-green" icon={Gift} label="Bonus" to="/deposit" />
            <Tile
              cls="bg-tile-blue"
              icon={CalendarCheck}
              label="Sign In"
              onClick={() => setCheckinOpen(true)}
            />
            <Tile cls="bg-tile-orange" icon={Coins} label="Free Coins" to="/deposit" />
            <Tile cls="bg-tile-pink" icon={UserPlus} label="Invite Friends" to="/invite" />
            <Tile
              cls="bg-tile-cyan"
              icon={TicketPercent}
              label="Promo Code"
              onClick={() => setPromoOpen(true)}
            />
          </div>
        </div>
      </div>

      <Dialog open={checkinOpen} onOpenChange={setCheckinOpen}>
        <DialogContent className="theme-member max-w-sm bg-card text-card-foreground">
          <DialogTitle>Daily Sign-in</DialogTitle>
          <DialogDescription>
            Sign in every day to grow your streak. Day 7 gives {formatCoins(base * 7)} coins.
          </DialogDescription>
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: 7 }).map((_, i) => {
              const day = i + 1;
              const done = day <= effective;
              return (
                <div
                  key={day}
                  className={cn(
                    "flex flex-col items-center rounded-lg border py-2 text-[10px]",
                    done
                      ? "border-success bg-success/10 text-success"
                      : "border-border text-muted-foreground",
                  )}
                >
                  <span>Day {day}</span>
                  <span className="font-bold">+{day * base}</span>
                </div>
              );
            })}
          </div>
          <Button
            variant="brand"
            size="lg"
            className="w-full rounded-full"
            disabled={checkedToday || busy}
            onClick={checkin}
          >
            {checkedToday ? "Come back tomorrow" : busy ? "Signing in…" : "Sign in now"}
          </Button>
        </DialogContent>
      </Dialog>

      <Dialog open={promoOpen} onOpenChange={setPromoOpen}>
        <DialogContent className="theme-member max-w-sm bg-card text-card-foreground">
          <DialogTitle>Promo Code</DialogTitle>
          <DialogDescription>
            Enter a code to get bonus coins. Each code works once per account.
          </DialogDescription>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="e.g. WELCOME500"
            className="h-12 rounded-xl border border-border bg-background px-4 uppercase outline-none focus:border-primary"
          />
          <Button
            variant="brand"
            size="lg"
            className="w-full rounded-full"
            disabled={busy}
            onClick={redeem}
          >
            {busy ? "Checking…" : "Redeem"}
          </Button>
        </DialogContent>
      </Dialog>
    </MemberLayout>
  );
}
