import { useRef } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { listGames } from "@/lib/games.functions";
import type { Game, GameQuery } from "@/lib/game-types";
import { GameCard, GameCardSkeleton } from "./GameCard";

export type RowSearch = {
  section?: "hot" | "new" | "all";
  type?: "slot" | "live" | "crash";
  provider?: string;
};

export function gamesQueryOptions(q: GameQuery) {
  return {
    queryKey: ["games", q] as const,
    queryFn: () => listGames({ data: q }),
    staleTime: 5 * 60_000,
  };
}

export function GameRow({
  title,
  icon,
  query,
  more,
  games,
}: {
  title: string;
  icon: string;
  query?: GameQuery;
  more?: RowSearch;
  games?: Game[];
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const { data, isLoading, isError } = useQuery({
    ...gamesQueryOptions(query ?? {}),
    enabled: !!query && !games,
  });
  const items = games ?? data?.items ?? [];

  const scroll = (dir: 1 | -1) =>
    scroller.current?.scrollBy({
      left: dir * scroller.current.clientWidth * 0.8,
      behavior: "smooth",
    });

  return (
    <section className="mt-6">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-display text-lg tracking-wide md:text-xl">
          <span>{icon}</span>
          {title}
        </h2>
        <div className="flex items-center gap-1.5">
          {more && (
            <Link
              to="/games"
              search={more}
              className="rounded-full bg-gradient-primary px-3 py-1 text-xs font-semibold text-primary-foreground"
            >
              More
            </Link>
          )}
          <button
            onClick={() => scroll(-1)}
            className="flex size-7 items-center justify-center rounded-full bg-surface-2 text-primary"
            aria-label="Scroll left"
          >
            <ArrowLeft className="size-4" />
          </button>
          <button
            onClick={() => scroll(1)}
            className="flex size-7 items-center justify-center rounded-full bg-gradient-primary text-primary-foreground"
            aria-label="Scroll right"
          >
            <ArrowRight className="size-4" />
          </button>
        </div>
      </div>
      {isError ? (
        <p className="rounded-xl bg-surface p-4 text-sm text-muted-foreground">
          Games could not load right now. Please refresh the page.
        </p>
      ) : (
        <div ref={scroller} className="flex snap-x gap-2.5 overflow-x-auto pb-1 scrollbar-none">
          {isLoading && !games
            ? Array.from({ length: 8 }).map((_, i) => (
                <GameCardSkeleton key={i} className="w-[30%] sm:w-36 md:w-40" />
              ))
            : items.map((g) => (
                <GameCard key={g.id} game={g} className="w-[30%] snap-start sm:w-36 md:w-40" />
              ))}
        </div>
      )}
    </section>
  );
}
