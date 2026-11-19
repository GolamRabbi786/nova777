import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Lock,
  Mail,
  Power,
  UserRound,
  Wallet,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { MemberLayout } from "@/components/site/MemberLayout";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/security")({
  head: () => ({
    meta: [
      { title: `Security Center — ${BRAND.name}` },
      {
        name: "description",
        content: "Keep your account safe: personal info, password and contact email.",
      },
      { property: "og:title", content: `Security Center — ${BRAND.name}` },
      {
        property: "og:description",
        content: "Keep your account safe: personal info, password and contact email.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SecurityPage,
});

function SecurityPage() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [pwOpen, setPwOpen] = useState(false);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);

  const checks = [
    {
      done: !!profile?.withdrawer_name,
      label: "Personal information",
      sub: "Complete personal information.",
      icon: UserRound,
      to: "/profile" as const,
    },
    {
      done: !!profile?.whatsapp || !!profile?.contact_phone,
      label: "Contact number",
      sub: "Add a WhatsApp or phone number.",
      icon: Wallet,
      to: "/profile" as const,
    },
    {
      done: true,
      label: "Change login password",
      sub: "Recommended letter and number combination",
      icon: Lock,
      action: () => setPwOpen(true),
    },
    {
      done: !!profile?.contact_email,
      label: "Email",
      sub: "Add a contact email",
      icon: Mail,
      to: "/profile" as const,
    },
  ];
  const pct = Math.round((checks.filter((c) => c.done).length / checks.length) * 100);
  const level = pct >= 100 ? "High" : pct >= 50 ? "Medium" : "Low";
  const bolts = Math.max(1, Math.round(pct / 20));

  async function changePassword() {
    if (pw.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    if (pw !== pw2) {
      toast.error("Passwords do not match");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Password updated");
    setPw("");
    setPw2("");
    setPwOpen(false);
  }

  return (
    <MemberLayout title="Security Center">
      <div className="p-3">
        <div className="flex items-center gap-4 rounded-xl bg-card p-4 shadow-sm">
          <div className="flex size-24 shrink-0 items-center justify-center rounded-full border-8 border-muted">
            <span className="text-3xl text-info">{pct}</span>
            <span className="text-sm text-info">%</span>
          </div>
          <div>
            <p className="font-semibold">Security Level: {level}</p>
            <div className="mt-1 flex gap-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <Zap
                  key={i}
                  className={cn(
                    "size-5",
                    i < bolts ? "fill-gold text-gold" : "text-muted-foreground/40",
                  )}
                />
              ))}
            </div>
          </div>
        </div>
        {pct < 100 && (
          <p className="my-4 text-center text-brand-red">
            Your account security level is {level}. Please improve your safety information.
          </p>
        )}
      </div>
      <ul className="divide-y divide-border bg-card">
        {checks.map((c) => {
          const inner = (
            <>
              <c.icon className="size-9 shrink-0 text-info" strokeWidth={1.4} />
              <div className="flex-1 text-left">
                <p className="flex items-center gap-2 font-semibold">
                  {c.label}
                  {c.done ? (
                    <CheckCircle2 className="size-5 fill-success text-card" />
                  ) : (
                    <AlertCircle className="size-5 fill-brand-red text-card" />
                  )}
                </p>
                <p className="text-sm text-muted-foreground">{c.sub}</p>
              </div>
              <ChevronRight className="size-5 text-muted-foreground" />
            </>
          );
          return (
            <li key={c.label}>
              {c.to ? (
                <Link to={c.to} className="flex items-center gap-4 px-4 py-4">
                  {inner}
                </Link>
              ) : (
                <button onClick={c.action} className="flex w-full items-center gap-4 px-4 py-4">
                  {inner}
                </button>
              )}
            </li>
          );
        })}
        <li>
          <button
            onClick={async () => {
              await signOut();
              navigate({ to: "/" });
            }}
            className="flex w-full items-center gap-4 px-4 py-4"
          >
            <Power className="size-9 text-info" strokeWidth={1.4} />
            <div className="text-left">
              <p className="font-semibold">Logout</p>
              <p className="text-sm text-muted-foreground">Logout safely</p>
            </div>
          </button>
        </li>
      </ul>

      <Dialog open={pwOpen} onOpenChange={setPwOpen}>
        <DialogContent className="theme-member max-w-sm bg-card text-card-foreground">
          <DialogTitle>Change login password</DialogTitle>
          <DialogDescription>Use at least 6 characters with letters and numbers.</DialogDescription>
          <input
            type="password"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            placeholder="New password"
            className="h-12 rounded-xl border border-border bg-background px-4 outline-none focus:border-primary"
          />
          <input
            type="password"
            value={pw2}
            onChange={(e) => setPw2(e.target.value)}
            placeholder="Confirm new password"
            className="h-12 rounded-xl border border-border bg-background px-4 outline-none focus:border-primary"
          />
          <Button
            variant="brand"
            size="lg"
            className="w-full rounded-full"
            disabled={busy}
            onClick={changePassword}
          >
            {busy ? "Saving…" : "Save password"}
          </Button>
        </DialogContent>
      </Dialog>
    </MemberLayout>
  );
}
