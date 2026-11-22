import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { BRAND } from "@/lib/brand";
import { usePlayerNames } from "@/lib/admin";
import { Badge, Empty, PageHeader, Pager, Panel, shortDate } from "@/components/admin/ui";

export const Route = createFileRoute("/admin/plays")({
  head: () => ({
    meta: [
      { title: `Game Plays — ${BRAND.name} Admin` },
      { name: "description", content: "Which games players opened, and when." },
      { property: "og:title", content: `Game Plays — ${BRAND.name} Admin` },
      { property: "og:description", content: "Which games players opened, and when." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: PlaysPage,
});

const PAGE = 40;

function PlaysPage() {
  const [page, setPage] = useState(0);
  const q = useQuery({
    queryKey: ["admin-plays", page],
    queryFn: async () => {
      const { data, error, count } = await supabase
        .from("game_plays")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false })
        .range(page * PAGE, page * PAGE + PAGE - 1);
      if (error) throw error;
      return { rows: data ?? [], count: count ?? 0 };
    },
  });
  const names = usePlayerNames((q.data?.rows ?? []).map((r) => r.user_id));
  const pages = Math.max(1, Math.ceil((q.data?.count ?? 0) / PAGE));

  return (
    <>
      <PageHeader title="Game Plays" subtitle={`${q.data?.count ?? 0} games opened`} />
      <Panel>
        <ul className="divide-y divide-border">
          {(q.data?.rows ?? []).map((r) => (
            <li key={r.id} className="flex items-center gap-3 py-2.5 text-sm">
              {r.thumbnail ? (
                <img src={r.thumbnail} alt="" loading="lazy" className="size-10 rounded-lg object-cover" />
              ) : (
                <span className="size-10 rounded-lg bg-surface-2" />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{r.title}</span>
                <span className="text-xs text-muted-foreground">{r.provider}</span>
              </span>
              <Badge tone="info">{r.game_type}</Badge>
              <span className="hidden w-32 truncate sm:block">{names?.get(r.user_id) ?? "…"}</span>
              <span className="w-24 text-right text-xs text-muted-foreground">{shortDate(r.created_at)}</span>
            </li>
          ))}
        </ul>
        {q.data && q.data.rows.length === 0 && <Empty text="No games played yet" />}
        <Pager page={page} pages={pages} setPage={setPage} />
      </Panel>
    </>
  );
}
