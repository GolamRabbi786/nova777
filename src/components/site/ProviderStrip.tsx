import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Building2 } from "lucide-react";
import { listProviders } from "@/lib/games.functions";
import { ProviderCard } from "./ProviderCard";

export function ProviderStrip() {
  const { data } = useQuery({
    queryKey: ["providers"],
    queryFn: () => listProviders(),
    staleTime: 10 * 60_000,
  });
  if (!data?.length) return null;

  return (
    <section className="mt-8">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-xl tracking-wide md:text-2xl">
            <Building2 className="size-5 text-primary" /> Game Providers
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">Official collections from every connected studio</p>
        </div>
        <Link to="/providers" className="flex shrink-0 items-center gap-1 text-xs font-semibold text-primary">
          View all <ArrowRight className="size-3.5" />
        </Link>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
        {data.slice(0, 12).map((provider) => (
          <div key={provider.slug} className="w-36 shrink-0 sm:w-40">
            <ProviderCard provider={provider} />
          </div>
        ))}
      </div>
    </section>
  );
}
