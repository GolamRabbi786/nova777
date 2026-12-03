import { createFileRoute, Link } from "@tanstack/react-router";
import { Headphones, Smartphone } from "lucide-react";
import { AppShell } from "@/components/site/AppShell";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { BRAND } from "@/lib/brand";

export const Route = createFileRoute("/support")({
  head: () => ({
    meta: [
      { title: `Help Center — ${BRAND.name}` },
      { name: "description", content: "Answers about coins, games, accounts and the mobile app." },
      { property: "og:title", content: `Help Center — ${BRAND.name}` },
      {
        property: "og:description",
        content: "Answers about coins, games, accounts and the mobile app.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SupportPage,
});

const faqs = [
  [
    "Are the coins real money?",
    `No. Coins on ${BRAND.name} are virtual play credits. They are free and cannot be bought, sold or withdrawn.`,
  ],
  [
    "How do I get more coins?",
    "Use Deposit to claim free coins (100–25,000 per top-up), sign in daily on My Rewards, or redeem a promo code.",
  ],
  [
    "A game does not load",
    "Tap the reload button at the top of the game screen. If it still fails, go back and open the game again.",
  ],
  [
    "I forgot my password",
    "If you are still signed in, change it in Security Center. Otherwise contact customer service.",
  ],
  [
    "How does Invite Friends work?",
    "Share your link from Invite Friends. When a friend registers with it, they count toward your tier.",
  ],
] as const;

function SupportPage() {
  return (
    <AppShell>
      <h1 className="font-display text-3xl tracking-wide">Help Center</h1>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <div className="flex items-center gap-3 rounded-2xl bg-card p-4 ring-1 ring-border">
          <span className="flex size-12 items-center justify-center rounded-full bg-gradient-primary text-primary-foreground">
            <Headphones className="size-6" />
          </span>
          <div>
            <p className="font-semibold">Customer Service</p>
            <p className="text-sm text-muted-foreground">
              Live chat is coming soon. Check the answers below.
            </p>
          </div>
        </div>
        <Link
          to="/install"
          className="flex items-center gap-3 rounded-2xl bg-card p-4 ring-1 ring-border transition hover:ring-primary"
        >
          <span className="flex size-12 items-center justify-center rounded-full bg-gradient-gold text-background">
            <Smartphone className="size-6" />
          </span>
          <div>
            <p className="font-semibold">Install App</p>
            <p className="text-sm text-muted-foreground">
              Add {BRAND.name} to your Android or iPhone home screen with step-by-step instructions.
            </p>
          </div>
        </Link>
      </div>
      <Accordion
        type="single"
        collapsible
        className="mt-6 rounded-2xl bg-card px-4 ring-1 ring-border"
      >
        {faqs.map(([q, a]) => (
          <AccordionItem key={q} value={q}>
            <AccordionTrigger>{q}</AccordionTrigger>
            <AccordionContent className="text-muted-foreground">{a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </AppShell>
  );
}
