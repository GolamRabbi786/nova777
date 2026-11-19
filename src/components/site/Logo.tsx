import { Link } from "@tanstack/react-router";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      to="/"
      className={cn("flex items-center gap-1.5", className)}
      aria-label={`${BRAND.name} home`}
    >
      <span className="flex size-8 items-center justify-center rounded-lg bg-gradient-primary font-display text-sm text-primary-foreground shadow-glow">
        {BRAND.short}
      </span>
      <span className="font-display text-xl tracking-wide text-gradient-gold">{BRAND.name}</span>
    </Link>
  );
}
