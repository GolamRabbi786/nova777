import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { BRAND, formatCoins } from "@/lib/brand";
import { rpcErrorMessage } from "@/lib/history";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge, Empty, FieldLabel, PageHeader, Panel, inputCls, shortDate } from "@/components/admin/ui";

export const Route = createFileRoute("/admin/promos")({
  head: () => ({
    meta: [
      { title: `Promo Codes — ${BRAND.name} Admin` },
      { name: "description", content: "Create promo codes that give players free coins." },
      { property: "og:title", content: `Promo Codes — ${BRAND.name} Admin` },
      { property: "og:description", content: "Create promo codes that give players free coins." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: PromosPage,
});

function PromosPage() {
  const promos = useQuery({
    queryKey: ["admin-promos"],
    queryFn: async () => {
      const { data, error } = await supabase.from("promo_codes").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const [code, setCode] = useState("");
  const [amount, setAmount] = useState("");
  const [maxUses, setMaxUses] = useState("");
  const [expires, setExpires] = useState("");
  const [busy, setBusy] = useState(false);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    const n = Number(amount);
    if (!/^[A-Z0-9_-]{3,32}$/.test(c)) {
      toast.error("Code: 3–32 letters or numbers");
      return;
    }
    if (!Number.isFinite(n) || n <= 0) {
      toast.error("Enter the coin amount");
      return;
    }
    setBusy(true);
    const { error } = await supabase.from("promo_codes").insert({
      code: c,
      amount: n,
      max_uses: maxUses ? Number(maxUses) : null,
      expires_at: expires ? new Date(expires + "T23:59:59").toISOString() : null,
    });
    setBusy(false);
    if (error) {
      toast.error(/duplicate/i.test(error.message) ? "That code already exists" : rpcErrorMessage(error));
      return;
    }
    toast.success(`Promo code ${c} created`);
    setCode("");
    setAmount("");
    setMaxUses("");
    setExpires("");
    promos.refetch();
  }

  async function setActive(c: string, active: boolean) {
    const { error } = await supabase.from("promo_codes").update({ active }).eq("code", c);
    if (error) {
      toast.error(rpcErrorMessage(error));
      return;
    }
    promos.refetch();
  }

  async function remove(c: string) {
    const { error } = await supabase.from("promo_codes").delete().eq("code", c);
    if (error) {
      toast.error(rpcErrorMessage(error));
      return;
    }
    toast.success(`${c} deleted`);
    promos.refetch();
  }

  return (
    <>
      <PageHeader title="Promo Codes" subtitle="Players redeem these on the Rewards page. Each player can use a code once." />
      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        <Panel title="New code">
          <form onSubmit={create} className="space-y-3">
            <FieldLabel label="Code">
              <input className={`${inputCls} font-mono uppercase`} value={code} maxLength={32} placeholder="e.g. EID2026" onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""))} />
            </FieldLabel>
            <FieldLabel label="Coins given">
              <input className={inputCls} inputMode="numeric" value={amount} placeholder="e.g. 500" onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} />
            </FieldLabel>
            <FieldLabel label="Max total uses" hint="Empty = unlimited">
              <input className={inputCls} inputMode="numeric" value={maxUses} onChange={(e) => setMaxUses(e.target.value.replace(/\D/g, ""))} />
            </FieldLabel>
            <FieldLabel label="Last day" hint="Empty = never expires">
              <input className={inputCls} type="date" value={expires} onChange={(e) => setExpires(e.target.value)} />
            </FieldLabel>
            <Button type="submit" variant="hero" className="w-full" disabled={busy}>
              <Plus /> Create code
            </Button>
          </form>
        </Panel>
        <Panel title="All codes">
          {promos.data && promos.data.length === 0 && <Empty text="No promo codes yet" />}
          <ul className="divide-y divide-border">
            {(promos.data ?? []).map((p) => {
              const expired = p.expires_at && new Date(p.expires_at) < new Date();
              const full = p.max_uses != null && p.uses >= p.max_uses;
              return (
                <li key={p.code} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                  <span className="font-mono text-base font-bold text-gold">{p.code}</span>
                  <span className="tabular-nums">+{formatCoins(p.amount)}</span>
                  <span className="text-xs text-muted-foreground">
                    used {p.uses}{p.max_uses != null ? ` / ${p.max_uses}` : ""}
                    {p.expires_at ? ` · until ${shortDate(p.expires_at)}` : ""}
                  </span>
                  {expired && <Badge tone="red">Expired</Badge>}
                  {full && <Badge tone="red">Used up</Badge>}
                  <span className="ml-auto flex items-center gap-3">
                    <Switch checked={p.active} onCheckedChange={(v) => setActive(p.code, v)} aria-label="Active" />
                    <Button size="icon" variant="ghost" onClick={() => remove(p.code)} aria-label={`Delete ${p.code}`}>
                      <Trash2 className="text-brand-red" />
                    </Button>
                  </span>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>
    </>
  );
}
