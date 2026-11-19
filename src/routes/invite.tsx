import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { QRCodeCanvas } from "qrcode.react";
import {
  Copy,
  Dices,
  HandCoins,
  Send,
  UsersRound,
  MessageCircle,
  Facebook,
  Twitter,
} from "lucide-react";
import { toast } from "sonner";
import { MemberLayout } from "@/components/site/MemberLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/invite")({
  head: () => ({
    meta: [
      { title: `Invite Friends — ${BRAND.name}` },
      { name: "description", content: "Share your invite link and climb the referral tiers." },
      { property: "og:title", content: `Invite Friends — ${BRAND.name}` },
      {
        property: "og:description",
        content: "Share your invite link and climb the referral tiers.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: InvitePage,
});

const tabs = ["Overview", "Rewards", "Records"] as const;

function InvitePage() {
  const { profile, user } = useAuth();
  const [tab, setTab] = useState<(typeof tabs)[number]>("Overview");
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  const link = profile ? `${origin}/?r=${profile.invite_code}` : "";

  const { data: count = 0 } = useQuery({
    queryKey: ["invite-count", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_invite_count");
      if (error) throw error;
      return Number(data ?? 0);
    },
  });

  const share = [
    {
      label: "Facebook",
      icon: Facebook,
      cls: "bg-info",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`,
    },
    {
      label: "X",
      icon: Twitter,
      cls: "bg-foreground",
      href: `https://twitter.com/intent/tweet?url=${encodeURIComponent(link)}`,
    },
    {
      label: "Telegram",
      icon: Send,
      cls: "bg-info",
      href: `https://t.me/share/url?url=${encodeURIComponent(link)}`,
    },
    {
      label: "WhatsApp",
      icon: MessageCircle,
      cls: "bg-success",
      href: `https://wa.me/?text=${encodeURIComponent(link)}`,
    },
  ];

  const tiers = [
    { icon: UsersRound, label: "Qualified Invitees", value: count, goal: 5 },
    { icon: HandCoins, label: "Monthly Top-ups", value: 0, goal: 5000 },
    { icon: Dices, label: "Monthly Games Played", value: 0, goal: 100 },
  ];

  return (
    <MemberLayout title="Invite Friends">
      <div className="sticky top-14 z-20 flex border-b border-border bg-card">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              "flex-1 py-3 text-sm",
              tab === t ? "border-b-2 border-info text-info" : "",
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "Overview" && (
        <div className="space-y-3 p-3">
          <section className="rounded-2xl bg-card p-3 shadow-sm">
            <h2 className="font-semibold text-info">Share with your friends</h2>
            <div className="mt-2 flex gap-3">
              <div className="shrink-0 rounded-lg bg-card p-1 ring-1 ring-border">
                {link ? (
                  <QRCodeCanvas value={link} size={88} />
                ) : (
                  <div className="size-[88px] animate-pulse bg-muted" />
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex items-center gap-2 rounded-full bg-muted py-1.5 pl-3 pr-1.5 text-xs">
                  <span className="flex-1 truncate">{link}</span>
                  <button
                    className="flex size-7 items-center justify-center rounded-full bg-info text-info-foreground"
                    onClick={async () => {
                      await navigator.clipboard.writeText(link);
                      toast.success("Invite link copied");
                    }}
                    aria-label="Copy invite link"
                  >
                    <Copy className="size-3.5" />
                  </button>
                </div>
                <div className="flex gap-1.5">
                  {share.map((s) => (
                    <a
                      key={s.label}
                      href={s.href}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Share on ${s.label}`}
                      className={cn(
                        "flex size-10 items-center justify-center rounded-lg text-primary-foreground",
                        s.cls,
                      )}
                    >
                      <s.icon className="size-5" />
                    </a>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  Invite code:{" "}
                  <span className="font-semibold text-foreground">{profile?.invite_code}</span>
                </p>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-2 gap-2">
            {[
              { label: "Today's Income", value: "🪙 0.00", cls: "bg-tile-blue" },
              { label: "Yesterday's Income", value: "🪙 0.00", cls: "bg-tile-violet" },
              { label: "Registers", value: String(count), cls: "bg-tile-violet" },
              { label: "Valid Referral", value: String(count), cls: "bg-tile-blue" },
            ].map((c) => (
              <div
                key={c.label}
                className={cn("rounded-xl p-3 text-center text-primary-foreground", c.cls)}
              >
                <p className="text-sm opacity-90">{c.label}</p>
                <p className="text-2xl font-semibold">{c.value}</p>
              </div>
            ))}
          </div>

          <section className="overflow-hidden rounded-2xl bg-card shadow-sm">
            <div className="bg-gradient-silver p-4">
              <p className="text-lg font-semibold">My Tier</p>
              <p className="mt-2 font-display text-4xl">L{count >= 5 ? 2 : 1}</p>
            </div>
            <div className="space-y-3 bg-info/10 p-4">
              {tiers.map((t) => (
                <div key={t.label} className="flex items-center gap-3 text-sm">
                  <t.icon className="size-6 shrink-0" />
                  <span className="w-32 leading-tight">{t.label}</span>
                  <div className="h-1.5 flex-1 rounded-full bg-card">
                    <div
                      className="h-full rounded-full bg-info"
                      style={{ width: `${Math.min(100, (t.value / t.goal) * 100)}%` }}
                    />
                  </div>
                  <span className="w-16 text-right tabular-nums">
                    {t.value}/{t.goal}
                  </span>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 divide-x divide-border p-4 text-center">
              <div>
                <p className="text-sm text-muted-foreground">Top-up Rebate</p>
                <p className="text-xl font-semibold">2.2%</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Play Rebate</p>
                <p className="text-xl font-semibold">0.6%</p>
              </div>
            </div>
          </section>
        </div>
      )}

      {tab === "Rewards" && (
        <div className="space-y-2 p-3">
          {[
            ["L1", "0 invitees", "2.2% / 0.6%"],
            ["L2", "5 invitees", "2.5% / 0.8%"],
            ["L3", "15 invitees", "3.0% / 1.0%"],
            ["L4", "40 invitees", "3.5% / 1.2%"],
          ].map(([l, req, rate]) => (
            <div
              key={l}
              className="flex items-center justify-between rounded-xl bg-card p-4 shadow-sm"
            >
              <span className="font-display text-2xl">{l}</span>
              <span className="text-sm text-muted-foreground">{req}</span>
              <span className="text-sm font-semibold">{rate}</span>
            </div>
          ))}
          <p className="px-1 text-xs text-muted-foreground">Rebates are paid in virtual coins.</p>
        </div>
      )}

      {tab === "Records" && (
        <div className="m-3 rounded-2xl bg-card p-6 text-center shadow-sm">
          <p className="text-3xl font-semibold">{count}</p>
          <p className="text-sm text-muted-foreground">friends registered with your link</p>
        </div>
      )}
    </MemberLayout>
  );
}
