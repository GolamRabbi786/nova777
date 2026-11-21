import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ChevronLeft, Loader2, Maximize, RotateCw } from "lucide-react";
import { launchGame } from "@/lib/games.functions";
import { useAuth } from "@/lib/auth";
import { useLang } from "@/lib/prefs";
import { Button } from "@/components/ui/button";
import { BRAND } from "@/lib/brand";
import { parseGameKey } from "@/lib/game-types";

export const Route = createFileRoute("/play/$gameId")({
  head: () => ({
    meta: [
      { title: `Playing — ${BRAND.name}` },
      { name: "description", content: "Play this game with free virtual coins." },
      { property: "og:title", content: `Play — ${BRAND.name}` },
      { property: "og:description", content: "Play this game with free virtual coins." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: PlayPage,
});

function PlayPage() {
  const { gameId } = Route.useParams();
  const { user, ready, openAuth } = useAuth();
  const [lang] = useLang();
  const launch = useServerFn(launchGame);
  const router = useRouter();
  const [state, setState] = useState<{
    url?: string;
    title?: string;
    error?: string;
    loading: boolean;
  }>({ loading: true });
  const [attempt, setAttempt] = useState(0);
  // One launch per game/attempt, even when React runs the effect twice in development.
  const inflight = useRef<{ key: string; p: ReturnType<typeof launch> } | null>(null);

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      setState({ loading: false, error: "Please log in to play." });
      return;
    }
    const id = gameId;
    if (!parseGameKey(id)) {
      setState({ loading: false, error: "Game not found." });
      return;
    }
    let cancelled = false;
    setState({ loading: true });
    const key = `${id}:${lang}:${attempt}`;
    if (inflight.current?.key !== key)
      inflight.current = { key, p: launch({ data: { gameId: id, language: lang } }) };
    inflight.current.p
      .then((r) => !cancelled && setState({ loading: false, url: r.url, title: r.game.title }))
      .catch(
        (e: unknown) =>
          !cancelled &&
          setState({
            loading: false,
            error: e instanceof Error ? e.message : "Could not open the game",
          }),
      );
    return () => {
      cancelled = true;
    };
  }, [ready, user, gameId, lang, attempt, launch]);

  return (
    <div className="flex h-[100dvh] flex-col bg-topbar">
      <div className="flex h-12 shrink-0 items-center gap-2 px-2 text-topbar-foreground">
        <button
          onClick={() => router.history.back()}
          className="flex size-9 items-center justify-center"
          aria-label="Back"
        >
          <ChevronLeft className="size-6" />
        </button>
        <p className="flex-1 truncate font-semibold">{state.title ?? "Loading game…"}</p>
        <span className="hidden rounded-full bg-surface px-2 py-0.5 text-[11px] text-gold sm:inline">
          Free play
        </span>
        <button
          onClick={() => setAttempt((a) => a + 1)}
          className="flex size-9 items-center justify-center"
          aria-label="Reload game"
        >
          <RotateCw className="size-4" />
        </button>
        <button
          onClick={() => document.getElementById("game-frame")?.requestFullscreen?.()}
          className="flex size-9 items-center justify-center"
          aria-label="Full screen"
        >
          <Maximize className="size-4" />
        </button>
      </div>
      <div className="relative flex-1 bg-background">
        {state.loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-muted-foreground">
            <Loader2 className="size-8 animate-spin text-primary" />
            <p className="text-sm">Opening game…</p>
          </div>
        )}
        {state.error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
            <p className="text-foreground">{state.error}</p>
            <div className="flex gap-2">
              {!user ? (
                <Button variant="hero" onClick={() => openAuth("login")}>
                  Login
                </Button>
              ) : (
                <Button variant="hero" onClick={() => setAttempt((a) => a + 1)}>
                  Try again
                </Button>
              )}
              <Button asChild variant="pillOutline">
                <Link to="/">Back to lobby</Link>
              </Button>
            </div>
          </div>
        )}
        {state.url && (
          <iframe
            id="game-frame"
            key={state.url}
            src={state.url}
            title={state.title ?? "Game"}
            allow="autoplay; fullscreen"
            allowFullScreen
            className="absolute inset-0 h-full w-full border-0"
          />
        )}
      </div>
    </div>
  );
}
