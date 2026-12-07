import { useMemo, useState } from "react";
import { Gamepad2, Search, ChevronDown, ChevronUp, Users, Info, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { gameSummaries, type PlayRow } from "@/lib/history-report";
import { cn } from "@/lib/utils";

export function GameHistoryReport({
  rows,
  admin = false,
  names,
}: {
  rows: PlayRow[];
  admin?: boolean;
  names?: Map<string, string>;
}) {
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [provider, setProvider] = useState("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  const providers = useMemo(() => [...new Set(rows.map((row) => row.provider))].sort(), [rows]);
  const filtered = useMemo(
    () =>
      rows.filter(
        (r) =>
          (type === "all" || r.game_type === type) &&
          (provider === "all" || r.provider === provider) &&
          `${r.title} ${r.provider}`.toLowerCase().includes(search.toLowerCase()),
      ),
    [rows, type, provider, search],
  );
  const games = gameSummaries(filtered);
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Game launches", value: filtered.length, icon: Gamepad2 },
          { label: "Unique games", value: games.length, icon: Gamepad2 },
          { label: "Providers", value: new Set(filtered.map((r) => r.provider)).size, icon: Building2 },
          {
            label: admin ? "Players" : "Mode",
            value: admin ? new Set(filtered.map((r) => r.user_id)).size : "Demo",
            icon: Users,
          },
        ].map((item) => (
          <div key={item.label} className="min-w-0 rounded-xl border border-border bg-card p-3">
            <item.icon className="mb-2 size-4 text-info" />
            <p className="text-xs text-muted-foreground">{item.label}</p>
            <p className="mt-1 text-xl font-bold tabular-nums">{item.value}</p>
          </div>
        ))}
      </div>
      <div className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0 text-info" />
        <p>
          Demo launch records only. Round counts, wins, losses and wager turnover are not reported
          by the provider. “—” means unavailable, not zero.
        </p>
      </div>
      <div className="grid gap-2 sm:grid-cols-[1fr_12rem]">
        <label className="flex h-11 items-center gap-2 rounded-lg border border-border bg-card px-3 focus-within:border-info">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            aria-label="Search games"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Game or provider"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none"
          />
        </label>
        <select aria-label="Filter by provider" value={provider} onChange={(event) => setProvider(event.target.value)} className="h-11 rounded-lg border border-border bg-card px-3 text-sm">
          <option value="all">All providers</option>
          {providers.map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
      </div>
      <div className="flex flex-wrap gap-1">
        {["all", "slot", "live", "crash"].map((t) => (
          <Button
            key={t}
            size="sm"
            variant={type === t ? (admin ? "hero" : "brand") : "ghost"}
            onClick={() => setType(t)}
            className="capitalize"
          >
            {t}
          </Button>
        ))}
      </div>
      {!games.length && (
        <p className="py-12 text-center text-muted-foreground">No game records in this period</p>
      )}
      <div className="space-y-3">
        {games.map((game) => (
          <article
            key={game.key}
            className="overflow-hidden rounded-xl border border-border bg-card shadow-card"
          >
            <div className="flex items-center gap-3 p-4">
              {game.thumbnail ? (
                <img
                  src={game.thumbnail}
                  alt={game.title}
                  loading="lazy"
                  className="h-16 w-12 shrink-0 rounded object-cover"
                />
              ) : (
                <div className="flex h-16 w-12 shrink-0 items-center justify-center rounded bg-muted">
                  <Gamepad2 className="size-6 text-muted-foreground" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <h2 className="break-words font-semibold">{game.title}</h2>
                <p className="mt-1 break-words text-xs text-muted-foreground">
                  {game.provider} · {game.type}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Last opened {new Date(game.last).toLocaleString()}
                </p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold tabular-nums text-info">{game.launches}</p>
                <p className="text-[11px] text-muted-foreground">launches</p>
              </div>
            </div>
            <dl className="grid grid-cols-4 border-y border-border bg-muted/30 text-center">
              {["Rounds", "Win", "Loss", "Turnover"].map((label) => (
                <div key={label} className="min-w-0 px-1 py-3">
                  <dt className="text-[10px] text-muted-foreground">{label}</dt>
                  <dd className="mt-1 font-semibold">—</dd>
                </div>
              ))}
            </dl>
            <Button
              variant="ghost"
              className="w-full justify-between rounded-none px-4 text-xs"
              onClick={() => setExpanded(expanded === game.key ? null : game.key)}
              aria-expanded={expanded === game.key}
            >
              {admin ? `${game.players.size} players · Launch details` : "Launch details"}
              {expanded === game.key ? <ChevronUp /> : <ChevronDown />}
            </Button>
            {expanded === game.key && (
              <ul className="max-h-72 overflow-auto border-t border-border">
                {filtered
                  .filter(
                    (r) =>
                      (r.game_key ??
                        (r.game_id == null ? `${r.provider}:${r.title}` : String(r.game_id))) ===
                      game.key,
                  )
                  .map((r) => (
                    <li
                      key={r.id}
                      className="flex items-start justify-between gap-3 border-b border-border px-4 py-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p>{new Date(r.created_at).toLocaleString()}</p>
                        {admin && (
                          <p className="mt-1 break-words text-muted-foreground">
                            {names?.get(r.user_id) ?? r.user_id}
                          </p>
                        )}
                        <p className="mt-1 break-all text-[10px] text-muted-foreground">
                          Ref {r.id.slice(0, 8)}
                        </p>
                      </div>
                      <span className={cn("shrink-0 text-info")}>Demo launch</span>
                    </li>
                  ))}
              </ul>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
