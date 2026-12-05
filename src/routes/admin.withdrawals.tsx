import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ClipboardCheck, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { BRAND, formatCoins } from "@/lib/brand";
import { usePlayerNames } from "@/lib/admin";
import { rpcErrorMessage } from "@/lib/history";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  Badge,
  Empty,
  FieldLabel,
  PageHeader,
  Pager,
  Panel,
  shortDate,
  textareaCls,
} from "@/components/admin/ui";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/withdrawals")({
  head: () => ({
    meta: [
      { title: `Withdrawal Requests — ${BRAND.name} Admin` },
      {
        name: "description",
        content: "Review virtual coin withdrawal requests and refund rejected holds.",
      },
      { property: "og:title", content: `Withdrawal Requests — ${BRAND.name} Admin` },
      {
        property: "og:description",
        content: "Review virtual coin withdrawal requests and refund rejected holds.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminWithdrawalsPage,
});

type CoinRequest = Tables<"coin_withdraw_requests">;
type Filter = "pending" | "all" | "approved" | "rejected";
type Review = { request: CoinRequest; approve: boolean };
const PAGE = 30;

const filters: { key: Filter; label: string }[] = [
  { key: "pending", label: "Pending" },
  { key: "all", label: "All" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
];

function statusTone(status: string): "gold" | "success" | "red" {
  return status === "approved" ? "success" : status === "rejected" ? "red" : "gold";
}

function AdminWithdrawalsPage() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<Filter>("pending");
  const [page, setPage] = useState(0);
  const [review, setReview] = useState<Review | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const list = useQuery({
    queryKey: ["admin-coin-withdrawals", filter, page],
    refetchInterval: 30_000,
    queryFn: async () => {
      let query = supabase
        .from("coin_withdraw_requests")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false })
        .range(page * PAGE, page * PAGE + PAGE - 1);
      if (filter !== "all") query = query.eq("status", filter);
      const { data, error, count } = await query;
      if (error) throw error;
      return { rows: data ?? [], count: count ?? 0 };
    },
  });
  const names = usePlayerNames((list.data?.rows ?? []).map((row) => row.user_id));
  const pages = Math.max(1, Math.ceil((list.data?.count ?? 0) / PAGE));

  function openReview(request: CoinRequest, approve: boolean) {
    setNote("");
    setReview({ request, approve });
  }

  async function confirmReview() {
    if (!review) return;
    setBusy(true);
    const { data, error } = await supabase.rpc("admin_review_coin_withdraw_request", {
      _request: review.request.id,
      _approve: review.approve,
      _note: note.trim(),
    });
    setBusy(false);
    if (error) {
      toast.error(rpcErrorMessage(error));
      return;
    }
    toast.success(
      review.approve
        ? `Approved. Held coins finalized; balance: ${formatCoins(data)}`
        : `Rejected. Held coins refunded; balance: ${formatCoins(data)}`,
    );
    setReview(null);
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["admin-coin-withdrawals"] }),
      qc.invalidateQueries({ queryKey: ["admin-coins"] }),
      qc.invalidateQueries({ queryKey: ["admin-stats"] }),
      qc.invalidateQueries({ queryKey: ["withdrawal-requests"] }),
      qc.invalidateQueries({ queryKey: ["profile"] }),
      qc.invalidateQueries({ queryKey: ["coin-history"] }),
    ]);
  }

  return (
    <>
      <PageHeader
        title="Virtual Withdrawals"
        subtitle={`${list.data?.count ?? 0} ${filter === "all" ? "total" : filter} requests`}
      />
      <Panel>
        <div className="mb-4 flex flex-wrap gap-1.5">
          {filters.map((item) => (
            <Button
              key={item.key}
              size="sm"
              variant={filter === item.key ? "hero" : "soft"}
              onClick={() => {
                setFilter(item.key);
                setPage(0);
              }}
            >
              {item.label}
            </Button>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr className="border-b border-border">
                <th className="py-2 pr-3">Requested</th>
                <th className="py-2 pr-3">Player</th>
                <th className="py-2 pr-3 text-right">Amount</th>
                <th className="py-2 pr-3">Player note</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Admin note</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(list.data?.rows ?? []).map((request) => (
                <tr key={request.id} className="align-top hover:bg-surface">
                  <td className="py-3 pr-3 text-xs text-muted-foreground">
                    {shortDate(request.created_at)}
                  </td>
                  <td className="py-3 pr-3 font-medium">{names?.get(request.user_id) ?? "…"}</td>
                  <td className="py-3 pr-3 text-right font-semibold tabular-nums text-gold">
                    {formatCoins(request.amount)}
                  </td>
                  <td className="max-w-40 py-3 pr-3 text-xs text-muted-foreground">
                    {request.note || "—"}
                  </td>
                  <td className="py-3 pr-3">
                    <Badge tone={statusTone(request.status)}>{request.status}</Badge>
                    {request.reviewed_at && (
                      <p className="mt-1 text-[10px] text-muted-foreground">
                        {shortDate(request.reviewed_at)}
                      </p>
                    )}
                  </td>
                  <td className="max-w-40 py-3 pr-3 text-xs text-muted-foreground">
                    {request.admin_note || "—"}
                  </td>
                  <td className="py-3 text-right">
                    {request.status === "pending" ? (
                      <div className="flex justify-end gap-1.5">
                        <Button size="sm" variant="hero" onClick={() => openReview(request, true)}>
                          <Check /> Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="soft"
                          className="text-brand-red"
                          onClick={() => openReview(request, false)}
                        >
                          <X /> Reject
                        </Button>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">Reviewed</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {list.isLoading && <div className="h-40 animate-pulse rounded-xl bg-surface" />}
          {list.error && (
            <p role="alert" className="py-8 text-center text-sm text-brand-red">
              {rpcErrorMessage(list.error)}
            </p>
          )}
          {list.data && list.data.rows.length === 0 && (
            <div className="flex flex-col items-center gap-2 py-6">
              <ClipboardCheck className="size-8 text-muted-foreground" />
              <Empty text={`No ${filter === "all" ? "" : filter} requests`} />
            </div>
          )}
        </div>
        <Pager page={page} pages={pages} setPage={setPage} />
      </Panel>

      <Dialog open={!!review} onOpenChange={(open) => !open && !busy && setReview(null)}>
        <DialogContent className="border-border bg-card text-card-foreground sm:max-w-md">
          <DialogTitle>
            {review?.approve ? "Approve" : "Reject"} virtual withdrawal request
          </DialogTitle>
          <DialogDescription>
            {review?.approve
              ? `${formatCoins(review.request.amount)} held virtual coins will be finalized for ${names?.get(review.request.user_id) ?? "this player"}.`
              : "The request will be rejected and all held coins returned to the player."}
          </DialogDescription>
          <FieldLabel label="Admin note" hint="Optional; visible to the player.">
            <textarea
              className={cn(textareaCls, "min-h-20 font-sans text-sm")}
              value={note}
              onChange={(event) => setNote(event.target.value.slice(0, 500))}
              placeholder={
                review?.approve ? "Approved virtual withdrawal request" : "Reason for rejection"
              }
              maxLength={500}
            />
          </FieldLabel>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="soft" disabled={busy} onClick={() => setReview(null)}>
              Cancel
            </Button>
            <Button
              variant={review?.approve ? "hero" : "destructive"}
              disabled={busy}
              onClick={confirmReview}
            >
              {busy ? "Saving…" : review?.approve ? "Confirm approval" : "Confirm rejection"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
