import { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { Link } from "@tanstack/react-router";
import b1 from "@/assets/banner-1.jpg.asset.json";
import b2 from "@/assets/banner-2.jpg.asset.json";
import b3 from "@/assets/banner-3.jpg.asset.json";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

const slides = [
  {
    img: b1.url,
    align: "left" as const,
    kicker: "Welcome bonus",
    title: "১,০০০ ফ্রি কয়েন",
    sub: "Register today and start spinning 3,800+ games instantly.",
    cta: { to: "/deposit" as const, label: "Claim coins" },
  },
  {
    img: b2.url,
    align: "right" as const,
    kicker: "Daily sign-in",
    title: "প্রতিদিন বোনাস",
    sub: "Sign in every day — up to 350 coins on a 7-day streak.",
    cta: { to: "/rewards" as const, label: "Get rewards" },
  },
  {
    img: b3.url,
    align: "center" as const,
    kicker: `${BRAND.name} VIP club`,
    title: "Invite & Win",
    sub: "Share your link and climb the VIP tiers with friends.",
    cta: { to: "/invite" as const, label: "Invite friends" },
  },
];

export function HeroCarousel() {
  const [ref, api] = useEmblaCarousel({ loop: true });
  const [index, setIndex] = useState(0);

  const onSelect = useCallback(() => {
    if (api) setIndex(api.selectedScrollSnap());
  }, [api]);

  useEffect(() => {
    if (!api) return;
    api.on("select", onSelect);
    const t = setInterval(() => api.scrollNext(), 5000);
    return () => {
      clearInterval(t);
      api.off("select", onSelect);
    };
  }, [api, onSelect]);

  return (
    <div className="relative overflow-hidden rounded-2xl">
      <div ref={ref} className="overflow-hidden">
        <div className="flex">
          {slides.map((s, i) => (
            <div key={i} className="relative min-w-0 flex-[0_0_100%]">
              <img
                src={s.img}
                alt=""
                className="aspect-[16/7] w-full object-cover md:aspect-[16/5]"
                loading={i === 0 ? "eager" : "lazy"}
              />
              <div
                className={cn(
                  "absolute inset-0 flex flex-col justify-center gap-1 p-4 md:gap-2 md:p-10",
                  s.align === "left" && "items-start text-left",
                  s.align === "right" && "items-end text-right",
                  s.align === "center" && "items-center text-center",
                )}
              >
                <span className="rounded-full bg-background/60 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-gold backdrop-blur md:text-xs">
                  {s.kicker}
                </span>
                <p className="font-display text-3xl leading-none text-gradient-gold drop-shadow md:text-6xl">
                  {s.title}
                </p>
                <p className="max-w-xs text-xs text-foreground/90 md:max-w-md md:text-base">
                  {s.sub}
                </p>
                <Link
                  to={s.cta.to}
                  className="mt-1 rounded-full bg-gradient-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground shadow-glow md:mt-3 md:px-6 md:py-2.5 md:text-sm"
                >
                  {s.cta.label}
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1.5">
        {slides.map((_, i) => (
          <button
            key={i}
            onClick={() => api?.scrollTo(i)}
            aria-label={`Slide ${i + 1}`}
            className={cn(
              "h-1.5 rounded-full bg-foreground/40 transition-all",
              i === index ? "w-6 bg-foreground" : "w-1.5",
            )}
          />
        ))}
      </div>
    </div>
  );
}
