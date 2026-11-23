import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Minus, Plus, Search, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { BRAND, formatCoins } from "@/lib/brand";
import { useAuth, type Profile } from "@/lib/auth";
import { rpcErrorMessage } from "@/lib/history";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Badge, Empty, FieldLabel, PageHeader, Panel, inputCls, shortDate } from "@/components/admin/ui";

export const Route = createFileRoute("/admin/players")({
  head: () => ({
    meta: [
      { title: `Players — ${BRAND.name} Admin` },
      { name: "description", content: "Search players, adjust coins, VIP level and block accounts." },
      { property: "og:title", content: `Players — ${BRAND.name} Admin` },
      { property: "og:description", content: "Search players, adjust coins, VIP level and block accounts." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: PlayersPage,
});

const PAGE = 30;

function PlayersPage() {
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const [status, setStatus] = useState<"all" | "blocked">("all");
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<Profile | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setTerm(q.trim());
      setPage(0);
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const list = useQuery({
    queryKey: ["admin-players", term, status, page],
    queryFn: async () => {
      let query = supabase
        .from("profiles")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false })
        .range(page * PAGE, page * PAGE + PAGE - 1);
      if (term) {
        const safe = term.replace(/[%,()]/g, "");
        query = query.or(`phone.ilike.%${safe}%,nickname.ilike.%${safe}%,invite_code.ilike.%${safe}%`);
      }
      if (status === "blocked") query = query.eq("is_blocked", true);
      const { data, error, count } = await query;
      if (error) throw error;
      return { rows: data ?? [], count: count ?? 0 };
    },
  });
  const pages = Math.max(1, Math.ceil((list.data?.count ?? 0) / PAGE));

  return (
    <>
      <PageHeader title="Players" subtitle={`${list.data?.count ?? 0} accounts`} />
      <Panel>
        <div className="mb-4 flex flex-wrap gap-2">
          <label className="flex h-10 min-w-56 flex-1 items-center gap-2 rounded-lg border border-input bg-background px-3 focus-within:border-primary">
            <Search className="size-4 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search phone, nickname or invite code"
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </label>
          {(["all", "blocked"] as const).map((s) => (
            <Button
              key={s}
              variant={status === s ? "hero" : "soft"}
              size="sm"
              className="h-10 px-4"
              onClick={() => {
                setStatus(s);
                setPage(0);
              }}
            >
              {s === "all" ? "All" : "Blocked"}
            </Button>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr className="border-b border-border">
                <th className="py-2 pr-3">Player</th>
                <th className="py-2 pr-3 text-right">Coins</th>
                <th className="py-2 pr-3">VIP</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Joined</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(list.data?.rows ?? []).map((p) => (
                <tr key={p.id} className="hover:bg-surface">
                  <td className="py-2.5 pr-3">
                    <p className="font-semibold">{p.nickname || p.phone}</p>
                    <p className="text-xs text-muted-foreground">{p.phone}</p>
                  </td>
                  <td className="py-2.5 pr-3 text-right tabular-nums text-gold">{formatCoins(p.coins)}</td>
                  <td className="py-2.5 pr-3"><Badge tone="gold">VIP {p.vip_level}</Badge></td>
                  <td className="py-2.5 pr-3">
                    {p.is_blocked ? <Badge tone="red">Blocked</Badge> : <Badge tone="success">Active</Badge>}
                  </td>
                  <td className="py-2.5 pr-3 text-xs text-muted-foreground">{shortDate(p.created_at)}</td>
                  <td className="py-2.5 text-right">
                    <Button size="sm" variant="soft" onClick={() => setOpen(p)}>
                      Manage
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {list.data && list.data.rows.length === 0 && <Empty text="No players found" />}
          {list.isLoading && <div className="h-40 animate-pulse rounded-xl bg-surface" />}
        </div>

        <div className="mt-4 flex items-center justify-end gap-2 text-sm text-muted-foreground">
          <span>Page {page + 1} of {pages}</span>
          <Button size="icon" variant="soft" disabled={page === 0} onClick={() => setPage((p) => p - 1)} aria-label="Previous page">
            <ChevronLeft />
          </Button>
          <Button size="icon" variant="soft" disabled={page + 1 >= pages} onClick={() => setPage((p) => p + 1)} aria-label="Next page">
            <ChevronRight />
          </Button>
        </div>
      </Panel>

      <Sheet open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <SheetContent className="w-full overflow-y-auto border-border bg-card text-card-foreground sm:max-w-md">
          {open && <PlayerDetail key={open.id} id={open.id} onDone={() => list.refetch()} />}
        </SheetContent>
      </Sheet>
    </>
  );
}

function PlayerDetail({ id, onDone }: { id: string; onDone: () => void }) {
  const qc = useQueryClient();
  const { user } = useAuth();
  const detail = useQuery({
    queryKey: ["admin-player", id],
    queryFn: async () => {
      const [p, roles, tx, plays] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", id).single(),
        supabase.from("user_roles").select("role").eq("user_id", id),
        supabase.from("coin_transactions").select("*").eq("user_id", id).order("created_at", { ascending: false }).limit(15),
        supabase.from("game_plays").select("id", { count: "exact", head: true }).eq("user_id", id),
      ]);
      if (p.error) throw p.error;
      return {
        profile: p.data,
        isAdmin: (roles.data ?? []).some((r) => r.role === "admin"),
        tx: tx.data ?? [],
        plays: plays.count ?? 0,
      };
    },
  });
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [vip, setVip] = useState(0);
  const [blocked, setBlocked] = useState(false);
  const [adminNote, setAdminNote] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!detail.data) return;
    setVip(detail.data.profile.vip_level);
    setBlocked(detail.data.profile.is_blocked);
    setAdminNote(detail.data.profile.admin_note ?? "");
  }, [detail.data]);

  const refresh = async () => {
    await qc.invalidateQueries({ queryKey: ["admin-player", id] });
    qc.invalidateQueries({ queryKey: ["admin-stats"] });
    onDone();
  };

  async function adjust(sign: 1 | -1) {
    const n = Number(amount);
    if (!Number.isFinite(n) || n <= 0) {
      toast.error("Enter a coin amount");
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.rpc("admin_adjust_coins", { _user: id, _amount: sign * n, _note: note });
    setBusy(false);
    if (error) {
      toast.error(rpcErrorMessage(error));
      return;
    }
    toast.success(`Done. New balance: ${formatCoins(data)}`);
    setAmount("");
    setNote("");
    await refresh();
  }

  async function saveAccount() {
    setBusy(true);
    const { error } = await supabase.rpc("admin_update_player", { _user: id, _vip: vip, _blocked: blocked, _note: adminNote });
    setBusy(false);
    if (error) {
      toast.error(rpcErrorMessage(error));
      return;
    }
    toast.success("Player updated");
    await refresh();
  }

  async function toggleAdmin(make: boolean) {
    setBusy(true);
    const { error } = await supabase.rpc("admin_set_admin", { _user: id, _make_admin: make });
    setBusy(false);
    if (error) {
      toast.error(rpcErrorMessage(error));
      return;
    }
    toast.success(make ? "Admin access given" : "Admin access removed");
    await refresh();
  }

  const d = detail.data;
  if (!d) return <div className="mt-10 h-60 animate-pulse rounded-xl bg-surface" />;
  const p = d.profile;

  return (
    <div className="space-y-5 pb-6">
      <div>
        <SheetTitle className="text-xl">{p.nickname || p.phone}</SheetTitle>
        <SheetDescription>
          {p.phone} · joined {shortDate(p.created_at)} · {d.plays} games played
        </SheetDescription>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-surface p-3">
          <p className="text-[11px] uppercase text-muted-foreground">Balance</p>
          <p className="text-lg font-bold tabular-nums text-gold">{formatCoins(p.coins)}</p>
        </div>
        <div className="rounded-xl bg-surface p-3">
          <p className="text-[11px] uppercase text-muted-foreground">Invite code</p>
          <p className="font-mono text-lg">{p.invite_code}</p>
        </div>
      </div>

      <div className="space-y-2 rounded-xl border border-border p-3">
        <p className="text-sm font-semibold">Add or remove coins</p>
        <input className={inputCls} inputMode="decimal" placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))} />
        <input className={inputCls} placeholder="Reason (shown in history)" value={note} maxLength={120} onChange={(e) => setNote(e.target.value)} />
        <div className="grid grid-cols-2 gap-2">
          <Button variant="hero" disabled={busy} onClick={() => adjust(1)}><Plus /> Add</Button>
          <Button variant="brand" disabled={busy} onClick={() => adjust(-1)}><Minus /> Remove</Button>
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-border p-3">
        <p className="text-sm font-semibold">Account</p>
        <FieldLabel label="VIP level">
          <select className={inputCls} value={vip} onChange={(e) => setVip(Number(e.target.value))}>
            {Array.from({ length: 11 }).map((_, i) => (
              <option key={i} value={i}>VIP {i}</option>
            ))}
          </select>
        </FieldLabel>
        <label className="flex items-center justify-between gap-3 text-sm">
          <span>
            Block this player
            <span className="block text-xs text-muted-foreground">Blocked players are logged out and cannot play.</span>
          </span>
          <Switch checked={blocked} onCheckedChange={setBlocked} disabled={p.id === user?.id} />
        </label>
        <FieldLabel label="Private admin note">
          <input className={inputCls} value={adminNote} maxLength={300} onChange={(e) => setAdminNote(e.target.value)} />
        </FieldLabel>
        <Button variant="hero" className="w-full" disabled={busy} onClick={saveAccount}>Save account</Button>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-xl border border-border p-3 text-sm">
        <span className="flex items-center gap-2">
          <ShieldCheck className="size-4 text-primary" />
          Admin access {d.isAdmin ? <Badge tone="success">Yes</Badge> : <Badge>No</Badge>}
        </span>
        <Button size="sm" variant="soft" disabled={busy || p.id === user?.id} onClick={() => toggleAdmin(!d.isAdmin)}>
          {d.isAdmin ? "Remove admin" : "Make admin"}
        </Button>
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold">Recent coin history</p>
        {d.tx.length === 0 && <Empty text="No coin history" />}
        <ul className="divide-y divide-border text-sm">
          {d.tx.map((t) => (
            <li key={t.id} className="flex items-center justify-between gap-2 py-2">
              <span className="min-w-0">
                <span className="block truncate">{t.note || t.kind}</span>
                <span className="text-xs text-muted-foreground">{shortDate(t.created_at)}</span>
              </span>
              <span className={Number(t.amount) >= 0 ? "tabular-nums text-success" : "tabular-nums text-brand-red"}>
                {Number(t.amount) >= 0 ? "+" : ""}{formatCoins(t.amount)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
