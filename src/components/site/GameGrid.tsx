import { useInfiniteQuery } from "@tanstack/react-query";
import { listGames } from "@/lib/games.functions";
import type { Game, GameQuery } from "@/lib/game-types";
import { Button } from "@/components/ui/button";
import { GameCard, GameCardSkeleton } from "./GameCard";

const PAGE = 30;

export function GameGrid({
  query,
  games,
}: {
  query?: Omit<GameQuery, "offset" | "limit">;
  games?: Game[];
}) {
  const q = useInfiniteQuery({
    queryKey: ["games-grid", query],
    enabled: !games,
    initialPageParam: 0,
    queryFn: ({ pageParam }) => listGames({ data: { ...query, offset: pageParam, limit: PAGE } }),
    getNextPageParam: (last, pages) => {
      const loaded = pages.reduce((n, p) => n + p.items.length, 0);
      return loaded < last.total ? loaded : undefined;
    },
    staleTime: 5 * 60_000,
  });

  const items = games ?? q.data?.pages.flatMap((p) => p.items) ?? [];
  const total = games ? games.length : (q.data?.pages[0]?.total ?? 0);
  const grid = "grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-8";

  if (!games && q.isError)
    return (
      <p className="rounded-xl bg-surface p-6 text-center text-sm text-muted-foreground">
        Games could not load right now. Please try again.
      </p>
    );

  if (!games && q.isLoading)
    return (
      <div className={grid}>
        {Array.from({ length: 16 }).map((_, i) => (
          <GameCardSkeleton key={i} />
        ))}
      </div>
    );

  if (items.length === 0)
    return (
      <p className="rounded-xl bg-surface p-10 text-center text-sm text-muted-foreground">
        No games found.
      </p>
    );

  return (
    <div>
      <p className="mb-2 text-xs text-muted-foreground">{total.toLocaleString()} games</p>
      <div className={grid}>
        {items.map((g) => (
          <GameCard key={g.id} game={g} />
        ))}
      </div>
      {!games && q.hasNextPage && (
        <div className="mt-6 flex justify-center">
          <Button variant="hero" onClick={() => q.fetchNextPage()} disabled={q.isFetchingNextPage}>
            {q.isFetchingNextPage ? "Loading…" : `Load more (${items.length}/${total})`}
          </Button>
        </div>
      )}
    </div>
  );
}
