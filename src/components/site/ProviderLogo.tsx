import { useEffect, useState } from "react";
import type { Provider } from "@/lib/game-types";
import { cn } from "@/lib/utils";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export function ProviderLogo({
  provider,
  className,
  imageClassName,
}: {
  provider: Pick<Provider, "name" | "logo">;
  className?: string;
  imageClassName?: string;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [provider.logo]);

  return (
    <span
      className={cn(
        "flex h-12 w-full items-center justify-center overflow-hidden rounded-lg bg-surface-2 px-3",
        className,
      )}
    >
      {provider.logo && !failed ? (
        <img
          src={provider.logo}
          alt={`${provider.name} logo`}
          loading="lazy"
          onError={() => setFailed(true)}
          className={cn("max-h-full max-w-full object-contain", imageClassName)}
        />
      ) : (
        <span className="font-display text-lg tracking-wide text-gradient-gold" aria-label={provider.name}>
          {initials(provider.name)}
        </span>
      )}
    </span>
  );
}
