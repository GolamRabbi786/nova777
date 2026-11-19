import { Heart, Play } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import type { Game } from "@/lib/game-types";
import { useAuth } from "@/lib/auth";
import { useFavorites } from "@/lib/favorites";
import { cn } from "@/lib/utils";

export function GameCard({ game, className }: { game: Game; className?: string }) {
  const { user, openAuth } = useAuth();
  const navigate = useNavigate();
  const { isFavorite, toggle } = useFavorites();
  const fav = isFavorite(game.id);

  function open() {
    if (!user) return openAuth("login");
    navigate({ to: "/play/$gameId", params: { gameId: String(game.id) } });
  }

  return (
    <div className={cn("group relative shrink-0", className)}>
      <button
        type="button"
        onClick={open}
        className="relative block aspect-[370/546] w-full overflow-hidden rounded-xl bg-surface-2 shadow-card ring-1 ring-border transition hover:-translate-y-0.5 hover:ring-primary"
        aria-label={`Play ${game.title}`}
      >
        {game.thumbnail ? (
          <img
            src={game.thumbnail}
            alt={game.title}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <span className="flex h-full items-center justify-center p-2 text-center font-display text-sm text-gold">
            {game.title}
          </span>
        )}
        <span className="absolute inset-0 flex items-center justify-center bg-background/60 opacity-0 transition group-hover:opacity-100">
          <span className="flex size-11 items-center justify-center rounded-full bg-gradient-primary text-primary-foreground shadow-glow">
            <Play className="size-5 fill-current" />
          </span>
        </span>
        {game.gameType !== "slot" && (
          <span className="absolute left-1.5 top-1.5 rounded bg-brand-red px-1.5 py-0.5 text-[10px] font-bold uppercase text-brand-red-foreground">
            {game.gameType}
          </span>
        )}
      </button>
      <button
        type="button"
        onClick={() => (user ? toggle(game) : openAuth("login"))}
        className={cn(
          "absolute right-1.5 top-1.5 flex size-7 items-center justify-center rounded-full bg-background/60 backdrop-blur transition",
          fav ? "text-brand-red" : "text-foreground/80 hover:text-foreground",
        )}
        aria-label={fav ? "Remove from favourites" : "Add to favourites"}
      >
        <Heart className={cn("size-4", fav && "fill-current")} />
      </button>
      <p className="mt-1.5 truncate text-xs text-muted-foreground">{game.title}</p>
    </div>
  );
}

export function GameCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("shrink-0", className)}>
      <div className="aspect-[370/546] w-full animate-pulse rounded-xl bg-surface-2" />
      <div className="mt-1.5 h-3 w-3/4 animate-pulse rounded bg-surface-2" />
    </div>
  );
}
