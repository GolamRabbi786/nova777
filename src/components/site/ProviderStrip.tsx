import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { listProviders } from "@/lib/games.functions";

export function ProviderStrip() {
  const { data } = useQuery({
    queryKey: ["providers"],
    queryFn: () => listProviders(),
    staleTime: 10 * 60_000,
  });
  if (!data?.length) return null;
  return (
    <section className="mt-6">
      <h2 className="mb-2 flex items-center gap-2 font-display text-lg tracking-wide md:text-xl">
        🏢 Providers
      </h2>
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        {data.map((p) => (
          <Link
            key={p.slug}
            to="/games"
            search={{ provider: p.slug }}
            className="flex h-16 w-28 shrink-0 flex-col items-center justify-center gap-1 rounded-xl bg-surface px-2 ring-1 ring-border transition hover:ring-primary"
          >
            {p.logo ? (
              <img
                src={p.logo}
                alt={p.name}
                loading="lazy"
                className="max-h-7 max-w-full object-contain"
              />
            ) : (
              <span className="text-xs font-semibold">{p.name}</span>
            )}
            <span className="text-[10px] text-muted-foreground">{p.games} games</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
