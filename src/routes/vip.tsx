import { createFileRoute } from "@tanstack/react-router";
import { Crown } from "lucide-react";
import { AppShell } from "@/components/site/AppShell";
import { useAuth } from "@/lib/auth";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/vip")({
  head: () => ({
    meta: [
      { title: `VIP Club — ${BRAND.name}` },
      { name: "description", content: "VIP levels, requirements and the perks at every tier." },
      { property: "og:title", content: `VIP Club — ${BRAND.name}` },
      {
        property: "og:description",
        content: "VIP levels, requirements and the perks at every tier.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: VipPage,
});

const levels = [
  { lv: 0, need: "Register", bonus: "1,000 welcome coins" },
  { lv: 1, need: "50 games played", bonus: "500 coins + 0.5% rebate" },
  { lv: 2, need: "200 games played", bonus: "1,500 coins + 0.8% rebate" },
  { lv: 3, need: "500 games played", bonus: "5,000 coins + 1.0% rebate" },
  { lv: 4, need: "1,500 games played", bonus: "15,000 coins + 1.2% rebate" },
  { lv: 5, need: "5,000 games played", bonus: "50,000 coins + 1.5% rebate" },
];

function VipPage() {
  const { profile } = useAuth();
  const mine = profile?.vip_level ?? -1;
  return (
    <AppShell>
      <h1 className="font-display text-3xl tracking-wide">VIP Club</h1>
      <p className="text-sm text-muted-foreground">
        Play more, level up, unlock bigger coin rewards.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {levels.map((l) => (
          <div
            key={l.lv}
            className={cn(
              "relative overflow-hidden rounded-2xl bg-card p-4 ring-1",
              mine === l.lv ? "ring-primary shadow-glow" : "ring-border",
            )}
          >
            <Crown className="absolute -right-3 -top-3 size-20 text-gold/10" />
            <p className="font-display text-3xl text-gradient-gold">VIP{l.lv}</p>
            <p className="mt-1 text-sm text-muted-foreground">Requirement: {l.need}</p>
            <p className="mt-1 text-sm">Reward: {l.bonus}</p>
            {mine === l.lv && (
              <span className="mt-2 inline-block rounded-full bg-gradient-primary px-3 py-0.5 text-xs font-semibold text-primary-foreground">
                Your level
              </span>
            )}
          </div>
        ))}
      </div>
    </AppShell>
  );
}
