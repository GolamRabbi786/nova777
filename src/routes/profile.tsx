import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Facebook, IdCard, Mail, MessageCircle, Smartphone, UserPen } from "lucide-react";
import { toast } from "sonner";
import { MemberLayout } from "@/components/site/MemberLayout";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { BRAND } from "@/lib/brand";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: `My Account Details — ${BRAND.name}` },
      { name: "description", content: "Update your name, nickname and contact details." },
      { property: "og:title", content: `My Account Details — ${BRAND.name}` },
      { property: "og:description", content: "Update your name, nickname and contact details." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

type Form = {
  withdrawer_name: string;
  nickname: string;
  facebook_id: string;
  google_id: string;
  whatsapp: string;
  contact_email: string;
  contact_phone: string;
};

function Input({
  icon: Icon,
  ...props
}: { icon: typeof Mail } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex h-14 items-center gap-3 rounded-xl bg-muted px-4 focus-within:ring-2 focus-within:ring-info">
      <Icon className="size-6 shrink-0 text-muted-foreground" strokeWidth={1.4} />
      <input
        {...props}
        className="flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
      />
    </label>
  );
}

function ProfilePage() {
  const { profile, refreshProfile } = useAuth();
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState<Form>({
    withdrawer_name: "",
    nickname: "",
    facebook_id: "",
    google_id: "",
    whatsapp: "",
    contact_email: "",
    contact_phone: "",
  });

  useEffect(() => {
    if (!profile) return;
    setF({
      withdrawer_name: profile.withdrawer_name ?? "",
      nickname: profile.nickname ?? "",
      facebook_id: profile.facebook_id ?? "",
      google_id: profile.google_id ?? "",
      whatsapp: profile.whatsapp ?? "",
      contact_email: profile.contact_email ?? "",
      contact_phone: profile.contact_phone ?? "",
    });
  }, [profile]);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value.slice(0, 120) }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    if (!f.nickname.trim()) {
      toast.error("Nickname cannot be empty");
      return;
    }
    if (f.contact_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.contact_email)) {
      toast.error("Please enter a valid email");
      return;
    }
    setBusy(true);
    const clean = (v: string) => (v.trim() ? v.trim() : null);
    const { error } = await supabase
      .from("profiles")
      .update({
        withdrawer_name: clean(f.withdrawer_name),
        nickname: f.nickname.trim(),
        facebook_id: clean(f.facebook_id),
        google_id: clean(f.google_id),
        whatsapp: clean(f.whatsapp),
        contact_email: clean(f.contact_email),
        contact_phone: clean(f.contact_phone),
        updated_at: new Date().toISOString(),
      })
      .eq("id", profile.id);
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Details saved");
    await refreshProfile();
  }

  return (
    <MemberLayout title="My Account">
      <form onSubmit={submit} className="space-y-4 bg-card p-4">
        <p className="text-xl">Username: {profile?.phone}</p>
        <div>
          <Input
            icon={IdCard}
            placeholder="Please fill in Full Name"
            value={f.withdrawer_name}
            onChange={set("withdrawer_name")}
          />
          <p className="mt-2 text-sm font-semibold text-brand-red">
            Please enter your full name exactly as it appears on your National Identity card.
          </p>
        </div>
        <Input
          icon={UserPen}
          placeholder="Please fill in Nickname"
          value={f.nickname}
          onChange={set("nickname")}
        />
        <Input
          icon={Facebook}
          placeholder="Please fill in Facebook ID"
          value={f.facebook_id}
          onChange={set("facebook_id")}
        />
        <Input
          icon={UserPen}
          placeholder="Please fill in Google"
          value={f.google_id}
          onChange={set("google_id")}
        />
        <Input
          icon={MessageCircle}
          placeholder="Please fill in WhatsApp"
          value={f.whatsapp}
          onChange={set("whatsapp")}
          inputMode="tel"
        />
        <Input
          icon={Mail}
          placeholder="Mailbox"
          type="email"
          value={f.contact_email}
          onChange={set("contact_email")}
        />
        <Input
          icon={Smartphone}
          placeholder="Please fill in Phone Number"
          value={f.contact_phone}
          onChange={set("contact_phone")}
          inputMode="tel"
        />
        <div>
          <p className="text-lg text-info">We care about your privacy</p>
          <p className="text-sm text-muted-foreground">Your details are only visible to you.</p>
        </div>
        <Button type="submit" variant="brand" size="xl" className="w-full" disabled={busy}>
          {busy ? "Saving…" : "Submit"}
        </Button>
      </form>
    </MemberLayout>
  );
}
