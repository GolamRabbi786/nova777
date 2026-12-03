import { createFileRoute } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import {
  Check,
  Chrome,
  Coins,
  Download,
  Gamepad2,
  Gift,
  MoreVertical,
  Plus,
  Share,
  ShieldCheck,
  Smartphone,
  SquarePlus,
} from "lucide-react";
import { toast } from "sonner";
import { MemberLayout, SectionTitle } from "@/components/site/MemberLayout";
import { Button } from "@/components/ui/button";
import { BRAND } from "@/lib/brand";
import { usePwaInstall } from "@/lib/pwa";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/install")({
  head: () => ({
    meta: [
      { title: `Install the app — ${BRAND.name}` },
      {
        name: "description",
        content: `Install ${BRAND.name} on your Android or iPhone home screen and play with free virtual coins.`,
      },
      { property: "og:title", content: `Install the app — ${BRAND.name}` },
      {
        property: "og:description",
        content: `Install ${BRAND.name} on your Android or iPhone home screen and play with free virtual coins.`,
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: InstallPage,
});

const benefits = [
  { icon: Gamepad2, title: "3,800+ games", text: "Open the full lobby from your home screen." },
  { icon: Coins, title: "Free virtual coins", text: "Claim top-ups, daily rewards and promo codes." },
  { icon: Gift, title: "Your rewards", text: "Keep your account, favourites and history together." },
  { icon: ShieldCheck, title: "Same secure account", text: "Use the same login and admin-controlled settings." },
];

function InstallPage() {
  const { canInstall, installed, isIos, install } = usePwaInstall();
  const [busy, setBusy] = useState(false);

  async function installApp() {
    if (!canInstall) {
      document.getElementById(isIos ? "iphone-steps" : "android-steps")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
      return;
    }
    setBusy(true);
    try {
      const outcome = await install();
      if (outcome === "accepted") toast.success(`${BRAND.name} added to your home screen`);
      if (outcome === "dismissed") toast.info("Installation cancelled. You can install it any time.");
    } catch {
      toast.error("Your browser could not open the install prompt. Follow the steps below instead.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <MemberLayout title="Install App" requireAuth={false}>
      <div className="space-y-4 p-4">
        <section className="overflow-hidden rounded-3xl bg-topbar text-topbar-foreground shadow-card">
          <div className="relative px-6 pb-7 pt-8 text-center">
            <div className="absolute inset-x-0 top-0 h-24 bg-gradient-primary opacity-20" />
            <img
              src="/icons/nova777-192.png"
              alt={`${BRAND.name} app icon`}
              className="relative mx-auto size-24 rounded-[1.75rem] shadow-glow"
              width="96"
              height="96"
            />
            <p className="relative mt-5 text-xs font-semibold uppercase tracking-[0.24em] text-gold">
              Free-to-play mobile app
            </p>
            <h2 className="relative mt-2 font-display text-4xl tracking-wide text-gradient-gold">
              {BRAND.name}
            </h2>
            <p className="relative mx-auto mt-2 max-w-sm text-sm text-topbar-foreground/70">
              Your games, rewards and virtual coin wallet—one tap away.
            </p>
            <Button
              variant="hero"
              size="xl"
              className="relative mt-6 w-full max-w-sm"
              onClick={installApp}
              disabled={busy || installed}
            >
              {installed ? <Check /> : <Download />}
              {installed
                ? "App installed"
                : busy
                  ? "Opening install prompt…"
                  : canInstall
                    ? "Install now"
                    : "See how to install"}
            </Button>
            <p className="relative mt-3 text-xs text-topbar-foreground/60">
              No APK download or app-store account needed.
            </p>
          </div>
        </section>

        <section className="grid grid-cols-2 gap-3">
          {benefits.map((benefit) => (
            <div key={benefit.title} className="rounded-2xl bg-card p-4 ring-1 ring-border">
              <span className="flex size-10 items-center justify-center rounded-xl bg-peach text-peach-foreground">
                <benefit.icon className="size-5" />
              </span>
              <h3 className="mt-3 font-semibold">{benefit.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{benefit.text}</p>
            </div>
          ))}
        </section>

        <section
          id="android-steps"
          className={cn(
            "scroll-mt-20 rounded-2xl bg-card p-4 ring-1 ring-border",
            !isIos && !canInstall && "ring-2 ring-primary",
          )}
        >
          <SectionTitle>
            <span className="flex items-center gap-2">
              <Chrome className="size-5 text-info" /> Android
            </span>
          </SectionTitle>
          <ol className="space-y-4">
            <InstallStep
              number="1"
              icon={<MoreVertical className="size-5" />}
              title="Open the browser menu"
              text="Open Nova777 in Chrome, then tap the three-dot menu at the top."
            />
            <InstallStep
              number="2"
              icon={<SquarePlus className="size-5" />}
              title="Choose Install app"
              text="Tap Install app. On some phones it is called Add to Home screen."
            />
            <InstallStep
              number="3"
              icon={<Smartphone className="size-5" />}
              title="Confirm and open"
              text="Tap Install, then launch Nova777 from your home screen."
            />
          </ol>
        </section>

        <section
          id="iphone-steps"
          className={cn(
            "scroll-mt-20 rounded-2xl bg-card p-4 ring-1 ring-border",
            isIos && "ring-2 ring-primary",
          )}
        >
          <SectionTitle>
            <span className="flex items-center gap-2">
              <Share className="size-5 text-info" /> iPhone & iPad
            </span>
          </SectionTitle>
          <ol className="space-y-4">
            <InstallStep
              number="1"
              icon={<Share className="size-5" />}
              title="Tap Share in Safari"
              text="Open Nova777 in Safari and tap the Share button at the bottom."
            />
            <InstallStep
              number="2"
              icon={<Plus className="size-5" />}
              title="Choose Add to Home Screen"
              text="Scroll the share menu and tap Add to Home Screen."
            />
            <InstallStep
              number="3"
              icon={<Check className="size-5" />}
              title="Tap Add"
              text="Keep the Nova777 name and tap Add at the top-right."
            />
          </ol>
        </section>

        <p className="rounded-xl bg-info/10 p-3 text-center text-xs leading-relaxed text-info">
          Installation adds a home-screen shortcut with an app-like full-screen experience. Games
          still need an internet connection. Coins remain virtual and cannot be bought or withdrawn.
        </p>
      </div>
    </MemberLayout>
  );
}

function InstallStep({
  number,
  icon,
  title,
  text,
}: {
  number: string;
  icon: ReactNode;
  title: string;
  text: string;
}) {
  return (
    <li className="flex gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-primary font-bold text-primary-foreground">
        {number}
      </span>
      <div>
        <p className="flex items-center gap-2 font-semibold">
          <span className="text-peach-foreground">{icon}</span>
          {title}
        </p>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</p>
      </div>
    </li>
  );
}
