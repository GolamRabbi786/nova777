import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CheckCircle2,
  Inbox,
  Loader2,
  MessageSquareText,
  RotateCcw,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { BRAND } from "@/lib/brand";
import { rpcErrorMessage } from "@/lib/history";
import { supportMessageError } from "@/lib/support";
import { cn } from "@/lib/utils";
import { Badge, Empty, PageHeader, Panel, StatCard, inputCls, shortDate } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SupportComposer, SupportThread, type SupportMessage } from "@/components/support/SupportChat";

export const Route = createFileRoute("/admin/support")({
  head: () => ({
    meta: [
      { title: `Support Inbox — ${BRAND.name} Admin` },
      { name: "description", content: "Read player support messages, reply and manage conversations." },
      { property: "og:title", content: `Support Inbox — ${BRAND.name} Admin` },
      { property: "og:description", content: "Read player support messages, reply and manage conversations." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminSupportPage,
});

type ConversationRow = {
  id: string;
  user_id: string;
  subject: string;
  status: "open" | "closed";
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
  profiles: { nickname: string; phone: string } | null;
};
type MessageSummary = Pick<SupportMessage, "conversation_id" | "sender_id" | "body" | "read_at" | "created_at">;

function AdminSupportPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | "open" | "closed">("all");

  const conversations = useQuery({
    queryKey: ["admin-support-conversations"],
    refetchInterval: 10_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("support_conversations")
        .select("*, profiles!support_conversations_user_id_fkey(nickname, phone)")
        .order("last_message_at", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data as unknown as ConversationRow[];
    },
  });
  const rows = useMemo(() => conversations.data ?? [], [conversations.data]);
  const idsKey = rows.map((row) => row.id).join(",");
  const summaries = useQuery({
    queryKey: ["admin-support-summaries", idsKey],
    enabled: rows.length > 0,
    refetchInterval: 10_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("support_messages")
        .select("conversation_id, sender_id, body, read_at, created_at")
        .in("conversation_id", rows.map((row) => row.id))
        .order("created_at", { ascending: false })
        .limit(2000);
      if (error) throw error;
      return data;
    },
  });

  const summaryMap = useMemo(() => {
    const map = new Map<string, { last?: MessageSummary; unread: number }>();
    for (const row of rows) map.set(row.id, { unread: 0 });
    for (const message of summaries.data ?? []) {
      const item = map.get(message.conversation_id);
      if (!item) continue;
      if (!item.last) item.last = message;
      const owner = rows.find((row) => row.id === message.conversation_id)?.user_id;
      if (message.sender_id === owner && !message.read_at) item.unread += 1;
    }
    return map;
  }, [rows, summaries.data]);

  const filtered = rows.filter((row) => {
    if (status !== "all" && row.status !== status) return false;
    const term = search.trim().toLowerCase();
    if (!term) return true;
    const last = summaryMap.get(row.id)?.last?.body ?? "";
    return [row.profiles?.nickname, row.profiles?.phone, row.subject, last]
      .some((value) => value?.toLowerCase().includes(term));
  });
  const selected = rows.find((row) => row.id === selectedId) ?? null;
  const totalUnread = rows.reduce((sum, row) => sum + (summaryMap.get(row.id)?.unread ?? 0), 0);

  const messages = useQuery({
    queryKey: ["admin-support-messages", selectedId],
    enabled: !!selectedId,
    refetchInterval: 5_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("support_messages")
        .select("*")
        .eq("conversation_id", selectedId!)
        .order("created_at")
        .limit(1000);
      if (error) throw error;
      return data;
    },
  });

  const selectedUnread = messages.data?.some((message) => message.sender_id !== user?.id && !message.read_at);
  useEffect(() => {
    if (!selectedId || !selectedUnread) return;
    void supabase.rpc("mark_support_messages_read", { _conversation_id: selectedId }).then(({ error }) => {
      if (error) return;
      void qc.invalidateQueries({ queryKey: ["admin-support-messages", selectedId] });
      void qc.invalidateQueries({ queryKey: ["admin-support-summaries"] });
    });
  }, [selectedId, selectedUnread, qc]);

  const invalidateAll = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["admin-support-conversations"] }),
      qc.invalidateQueries({ queryKey: ["admin-support-summaries"] }),
      qc.invalidateQueries({ queryKey: ["admin-support-messages", selectedId] }),
    ]);
  };
  const send = useMutation({
    mutationFn: async (body: string) => {
      if (!selectedId) throw new Error("Select a conversation first");
      const validation = supportMessageError(body);
      if (validation) throw new Error(validation);
      const { error } = await supabase.rpc("send_support_message", {
        _conversation_id: selectedId,
        _body: body,
      });
      if (error) throw error;
    },
    onSuccess: invalidateAll,
    onError: (error) => toast.error(rpcErrorMessage(error)),
  });
  const setConversationStatus = useMutation({
    mutationFn: async (next: "open" | "closed") => {
      if (!selectedId) throw new Error("Select a conversation first");
      const { error } = await supabase.rpc("admin_set_support_status", {
        _conversation_id: selectedId,
        _status: next,
      });
      if (error) throw error;
      return next;
    },
    onSuccess: async (next) => {
      toast.success(next === "closed" ? "Conversation closed" : "Conversation reopened");
      await invalidateAll();
    },
    onError: (error) => toast.error(rpcErrorMessage(error)),
  });

  return (
    <>
      <PageHeader title="Support Inbox" subtitle="Read player problems, reply privately and keep every conversation in one place." />
      <div className="mb-4 grid grid-cols-3 gap-3">
        <StatCard label="Conversations" value={rows.length} icon={<Inbox className="size-5" />} />
        <StatCard label="Open" value={rows.filter((row) => row.status === "open").length} icon={<MessageSquareText className="size-5" />} tone="info" />
        <StatCard label="Unread" value={totalUnread} icon={<Badge tone="gold">New</Badge>} tone="primary" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[360px_minmax(0,1fr)]">
        <Panel className={cn("p-3 md:p-4", selectedId && "hidden lg:block")}>
          <div className="space-y-2">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" />
              <input className={cn(inputCls, "pl-9")} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, phone or message" aria-label="Search support conversations" />
            </label>
            <Select value={status} onValueChange={(value) => setStatus(value as typeof status)}>
              <SelectTrigger className="w-full bg-background"><SelectValue placeholder="Filter status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All conversations</SelectItem>
                <SelectItem value="open">Open</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="mt-3 max-h-[590px] space-y-2 overflow-y-auto">
            {conversations.isLoading && <div className="flex justify-center py-12"><Loader2 className="animate-spin text-primary" /></div>}
            {conversations.isError && <Empty text="Inbox could not be loaded. Refresh to try again." />}
            {!conversations.isLoading && filtered.length === 0 && <Empty text="No matching conversations" />}
            {filtered.map((row) => {
              const summary = summaryMap.get(row.id);
              const name = row.profiles?.nickname || row.profiles?.phone || "Player";
              return (
                <button
                  key={row.id}
                  onClick={() => setSelectedId(row.id)}
                  className={cn(
                    "w-full rounded-xl border p-3 text-left transition",
                    selectedId === row.id ? "border-primary bg-primary/10" : "border-border bg-background hover:border-primary/60",
                  )}
                >
                  <div className="flex items-center gap-2">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-2 text-xs font-bold text-primary">{name.slice(0, 2).toUpperCase()}</span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold">{name}</span>
                        {!!summary?.unread && <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] text-primary-foreground">{summary.unread}</span>}
                      </span>
                      <span className="block truncate text-[11px] text-muted-foreground">{row.profiles?.phone}</span>
                    </span>
                    <Badge tone={row.status === "open" ? "success" : "muted"}>{row.status}</Badge>
                  </div>
                  <p className="mt-2 truncate text-xs text-muted-foreground">{summary?.last?.body ?? "No messages yet"}</p>
                  <p className="mt-1 text-[10px] text-muted-foreground">{shortDate(row.last_message_at ?? row.created_at)}</p>
                </button>
              );
            })}
          </div>
        </Panel>

        <Panel className={cn("overflow-hidden p-0 md:p-0", !selectedId && "hidden lg:block")}>
          {!selected || !user ? (
            <div className="flex h-[650px] flex-col items-center justify-center px-6 text-center">
              <span className="flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary"><MessageSquareText className="size-8" /></span>
              <h2 className="mt-4 font-semibold">Select a conversation</h2>
              <p className="mt-1 text-sm text-muted-foreground">Choose a player from the inbox to read and reply.</p>
            </div>
          ) : (
            <div className="flex h-[680px] flex-col">
              <div className="flex flex-wrap items-center gap-3 border-b border-border bg-surface px-3 py-3 sm:px-4">
                <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setSelectedId(null)} aria-label="Back to support inbox"><ArrowLeft /></Button>
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gradient-primary text-xs font-bold text-primary-foreground">{(selected.profiles?.nickname || "P").slice(0, 2).toUpperCase()}</span>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-sm font-semibold">{selected.profiles?.nickname || "Player"}</h2>
                  <p className="truncate text-xs text-muted-foreground">{selected.profiles?.phone} · {selected.subject}</p>
                </div>
                <Badge tone={selected.status === "open" ? "success" : "muted"}>{selected.status}</Badge>
                <Button
                  variant="soft"
                  size="sm"
                  disabled={setConversationStatus.isPending}
                  onClick={() => setConversationStatus.mutate(selected.status === "open" ? "closed" : "open")}
                >
                  {selected.status === "open" ? <CheckCircle2 /> : <RotateCcw />}
                  {selected.status === "open" ? "Close" : "Reopen"}
                </Button>
              </div>
              {messages.isError ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
                  <p className="text-sm text-muted-foreground">Messages could not be loaded.</p>
                  <Button variant="soft" onClick={() => void messages.refetch()}>Try again</Button>
                </div>
              ) : (
                <SupportThread messages={messages.data ?? []} currentUserId={user.id} otherLabel={selected.profiles?.nickname || "Player"} loading={messages.isLoading} />
              )}
              <SupportComposer busy={send.isPending} disabled={messages.isError} onSend={async (body) => { await send.mutateAsync(body); }} placeholder={`Reply to ${selected.profiles?.nickname || "player"}…`} />
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
