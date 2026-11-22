import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Eye, EyeOff, KeyRound, Loader2, ShieldCheck, User } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { adminSignIn } from "@/lib/admin.functions";
import { BRAND } from "@/lib/brand";
import { Button } from "@/components/ui/button";

export function AdminLogin({ signedInAs }: { signedInAs?: string | null }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const signIn = useServerFn(adminSignIn);
  const qc = useQueryClient();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!username.trim() || !password) {
      toast.error("Enter your admin username and password");
      return;
    }
    setBusy(true);
    try {
      const { email } = await signIn({ data: { username: username.trim(), password } });
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      await qc.invalidateQueries();
      toast.success("Welcome to the admin panel");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Login failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-topbar px-4">
      <div className="pointer-events-none absolute -left-32 -top-32 size-96 rounded-full bg-primary/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-24 size-[28rem] rounded-full bg-brand-red/15 blur-3xl" />
      <form
        onSubmit={submit}
        className="relative w-full max-w-sm space-y-4 rounded-3xl border border-border bg-card/95 p-7 shadow-card backdrop-blur"
      >
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-gradient-primary text-primary-foreground shadow-glow">
            <ShieldCheck className="size-7" />
          </span>
          <h1 className="font-display text-2xl text-gradient-gold">{BRAND.name} Admin</h1>
          <p className="text-xs text-muted-foreground">Control room — authorised staff only</p>
        </div>
        {signedInAs && (
          <p className="rounded-lg bg-muted px-3 py-2 text-center text-xs text-muted-foreground">
            You are signed in as player <b className="text-foreground">{signedInAs}</b>, which has no
            admin access. Log in with the admin account below.
          </p>
        )}
        <label className="flex h-11 items-center gap-2 rounded-xl border border-input bg-background px-3 focus-within:border-primary">
          <User className="size-4 text-muted-foreground" />
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Username"
            autoComplete="username"
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </label>
        <label className="flex h-11 items-center gap-2 rounded-xl border border-input bg-background px-3 focus-within:border-primary">
          <KeyRound className="size-4 text-muted-foreground" />
          <input
            type={show ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            autoComplete="current-password"
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="text-muted-foreground"
            aria-label={show ? "Hide password" : "Show password"}
          >
            {show ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
          </button>
        </label>
        <Button type="submit" variant="hero" size="xl" className="w-full" disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : null}
          {busy ? "Checking…" : "Login to admin"}
        </Button>
        <Link to="/" className="block text-center text-xs text-muted-foreground hover:text-foreground">
          ← Back to site
        </Link>
      </form>
    </div>
  );
}
