import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { BRAND } from "@/lib/brand";
import { rpcErrorMessage } from "@/lib/history";
import { DEFAULT_SETTINGS, siteSettingsKey, type SiteSettings } from "@/lib/site-settings";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { FieldLabel, PageHeader, Panel, inputCls, textareaCls } from "@/components/admin/ui";

export const Route = createFileRoute("/admin/settings")({
  head: () => ({
    meta: [
      { title: `Site Settings — ${BRAND.name} Admin` },
      { name: "description", content: "Change the notice, contact links, bonuses and maintenance mode." },
      { property: "og:title", content: `Site Settings — ${BRAND.name} Admin` },
      { property: "og:description", content: "Change the notice, contact links, bonuses and maintenance mode." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["admin-settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("site_settings").select("*").eq("id", 1).single();
      if (error) throw error;
      return data;
    },
  });
  const [s, setS] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (q.data) setS(q.data);
  }, [q.data]);
  const set = <K extends keyof SiteSettings>(k: K, v: SiteSettings[K]) => setS((x) => ({ ...x, [k]: v }));
  const num = (k: "welcome_bonus" | "checkin_base" | "topup_min" | "topup_max", label: string, hint?: string) => (
    <FieldLabel label={label} hint={hint}>
      <input className={inputCls} inputMode="numeric" value={String(s[k])} onChange={(e) => set(k, Number(e.target.value.replace(/\D/g, "")) || 0)} />
    </FieldLabel>
  );
  const link = (k: "whatsapp_url" | "telegram_url" | "facebook_url" | "support_email", label: string, ph: string) => (
    <FieldLabel label={label}>
      <input className={inputCls} value={s[k] ?? ""} placeholder={ph} onChange={(e) => set(k, e.target.value || null)} />
    </FieldLabel>
  );

  async function save() {
    if (s.topup_min <= 0 || s.topup_max < s.topup_min) {
      toast.error("Top-up max must be bigger than min");
      return;
    }
    const urls = [s.whatsapp_url, s.telegram_url, s.facebook_url].filter(Boolean) as string[];
    if (urls.some((u) => !/^https?:\/\//i.test(u))) {
      toast.error("Links must start with https://");
      return;
    }
    setBusy(true);
    const { id: _id, updated_at: _u, ...rest } = s;
    const { error } = await supabase
      .from("site_settings")
      .update({ ...rest, updated_at: new Date().toISOString() })
      .eq("id", 1);
    setBusy(false);
    if (error) {
      toast.error(rpcErrorMessage(error));
      return;
    }
    toast.success("Settings saved — players see them right away");
    qc.invalidateQueries({ queryKey: siteSettingsKey });
    q.refetch();
  }

  return (
    <>
      <PageHeader
        title="Site Settings"
        subtitle="Changes go live for every player."
        actions={<Button variant="hero" disabled={busy || !q.data} onClick={save}><Save /> Save changes</Button>}
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Scrolling notice">
          <FieldLabel label="Notice text" hint="Shown under the banner on the home page">
            <textarea className={`${textareaCls} font-sans text-sm`} maxLength={500} value={s.notice} onChange={(e) => set("notice", e.target.value)} />
          </FieldLabel>
        </Panel>
        <Panel title="Coins & bonuses">
          <div className="grid gap-3 sm:grid-cols-2">
            {num("welcome_bonus", "Welcome bonus", "Coins each new player gets")}
            {num("checkin_base", "Daily sign-in base", "Day 1 gets this, day 7 gets 7×")}
            {num("topup_min", "Free top-up minimum")}
            {num("topup_max", "Free top-up maximum")}
          </div>
        </Panel>
        <Panel title="Contact links">
          <div className="grid gap-3">
            {link("whatsapp_url", "WhatsApp link", "https://wa.me/8801XXXXXXXXX")}
            {link("telegram_url", "Telegram link", "https://t.me/yourchannel")}
            {link("facebook_url", "Facebook page", "https://facebook.com/yourpage")}
            {link("support_email", "Support email", "support@example.com")}
          </div>
        </Panel>
        <Panel title="Maintenance mode">
          <label className="mb-3 flex items-center justify-between gap-3 text-sm">
            <span>
              Pause the site for players
              <span className="block text-xs text-muted-foreground">Players see the message below and cannot open games. Admins still can.</span>
            </span>
            <Switch checked={s.maintenance} onCheckedChange={(v) => set("maintenance", v)} />
          </label>
          <FieldLabel label="Message">
            <input className={inputCls} maxLength={200} value={s.maintenance_message} onChange={(e) => set("maintenance_message", e.target.value)} />
          </FieldLabel>
        </Panel>
      </div>
    </>
  );
}
