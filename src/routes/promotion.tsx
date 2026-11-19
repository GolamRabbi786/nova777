import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/site/AppShell";
import { BRAND } from "@/lib/brand";
import b1 from "@/assets/banner-1.jpg.asset.json";
import b2 from "@/assets/banner-2.jpg.asset.json";
import b3 from "@/assets/banner-3.jpg.asset.json";

export const Route = createFileRoute("/promotion")({
  head: () => ({
    meta: [
      { title: `Promotions — ${BRAND.name}` },
      {
        name: "description",
        content: "Welcome coins, daily sign-in streaks, promo codes and invite rewards.",
      },
      { property: "og:title", content: `Promotions — ${BRAND.name}` },
      {
        property: "og:description",
        content: "Welcome coins, daily sign-in streaks, promo codes and invite rewards.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PromotionPage,
});

const promos = [
  {
    img: b1.url,
    title: "১,০০০ ওয়েলকাম কয়েন",
    text: "Every new player gets 1,000 free coins the moment they register.",
    to: "/deposit" as const,
    cta: "Top up",
  },
  {
    img: b2.url,
    title: "Daily Sign-in Streak",
    text: "Sign in daily: 50 coins on day 1, up to 350 coins on day 7.",
    to: "/rewards" as const,
    cta: "Sign in",
  },
  {
    img: b3.url,
    title: "Invite & Climb Tiers",
    text: "Share your link. Every friend who joins moves you closer to the next tier.",
    to: "/invite" as const,
    cta: "Invite",
  },
];

function PromotionPage() {
  return (
    <AppShell>
      <h1 className="font-display text-3xl tracking-wide">Promotions</h1>
      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {promos.map((p) => (
          <article
            key={p.title}
            className="overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-border"
          >
            <img src={p.img} alt="" className="aspect-[16/7] w-full object-cover" loading="lazy" />
            <div className="p-4">
              <h2 className="font-display text-xl text-gradient-gold">{p.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{p.text}</p>
              <Link
                to={p.to}
                className="mt-3 inline-block rounded-full bg-gradient-primary px-5 py-2 text-sm font-semibold text-primary-foreground"
              >
                {p.cta}
              </Link>
            </div>
          </article>
        ))}
      </div>
    </AppShell>
  );
}
