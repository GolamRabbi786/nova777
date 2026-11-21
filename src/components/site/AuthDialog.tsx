import { useEffect, useState } from "react";
import { Eye, EyeOff, Lock, Smartphone, X } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { BRAND, formatCoins, isValidPhone, phoneToEmail } from "@/lib/brand";
import { useSiteSettings } from "@/lib/site-settings";
import banner from "@/assets/banner-2.jpg.asset.json";

function Field({
  icon,
  type,
  placeholder,
  value,
  onChange,
  toggle,
}: {
  icon: React.ReactNode;
  type: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  toggle?: () => void;
}) {
  return (
    <label className="flex h-11 items-center gap-2 rounded-full border border-border bg-background px-4 text-sm focus-within:border-primary">
      <span className="text-muted-foreground">{icon}</span>
      <input
        className="flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        inputMode={type === "tel" ? "numeric" : undefined}
        autoComplete={type === "password" ? "current-password" : "tel"}
      />
      {toggle && (
        <button
          type="button"
          onClick={toggle}
          className="text-muted-foreground"
          aria-label="Show password"
        >
          {type === "password" ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      )}
    </label>
  );
}

export function AuthDialog() {
  const { authOpen, authMode, closeAuth, openAuth } = useAuth();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [agree, setAgree] = useState(true);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const isRegister = authMode === "register";
  const bonus = formatCoins(useSiteSettings().welcome_bonus).replace(/\.00$/, "");

  useEffect(() => {
    if (!authOpen) {
      setPassword("");
      setConfirm("");
    }
  }, [authOpen]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const p = phone.trim();
    if (!isValidPhone(p)) {
      toast.error("Please enter a valid phone number (digits only)");
      return;
    }
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    if (isRegister) {
      if (password !== confirm) {
        toast.error("Passwords do not match");
        return;
      }
      if (!agree) {
        toast.error("Please confirm you are 18+ and accept the terms");
        return;
      }
    }
    setBusy(true);
    try {
      if (isRegister) {
        const invite = window.localStorage.getItem("invite_code") ?? "";
        const { error } = await supabase.auth.signUp({
          email: phoneToEmail(p),
          password,
          options: { data: { phone: p, invite } },
        });
        if (error) throw error;
        toast.success(`Account created! ${bonus} welcome coins added.`);
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: phoneToEmail(p),
          password,
        });
        if (error) throw error;
        toast.success("Welcome back!");
      }
      closeAuth();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong";
      if (/already registered/i.test(msg))
        toast.error("This phone number is already registered. Please log in.");
      else if (/invalid login/i.test(msg)) toast.error("Wrong phone number or password");
      else toast.error(msg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={authOpen} onOpenChange={(o) => (o ? openAuth(authMode) : closeAuth())}>
      <DialogContent className="max-w-3xl gap-0 overflow-hidden border-border bg-card p-0 text-card-foreground [&>button]:hidden">
        <div className="grid md:grid-cols-2">
          <div className="relative hidden min-h-[420px] md:block">
            <img src={banner.url} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-fade-bottom" />
            <div className="absolute inset-x-0 bottom-0 p-6">
              <p className="font-display text-4xl text-gradient-gold">{BRAND.name}</p>
              <p className="mt-2 text-sm text-foreground/85">{BRAND.tagline}</p>
            </div>
          </div>
          <form onSubmit={submit} className="relative flex flex-col gap-3 p-6">
            <button
              type="button"
              onClick={closeAuth}
              className="absolute right-4 top-4 text-muted-foreground hover:text-foreground"
              aria-label="Close"
            >
              <X className="size-5" />
            </button>
            <DialogTitle className="text-lg font-semibold">
              {isRegister ? "Register" : "Login"}
            </DialogTitle>
            <DialogDescription className="sr-only">
              Sign in with your phone number and password
            </DialogDescription>
            <Field
              icon={<Smartphone className="size-4" />}
              type="tel"
              placeholder="Phone Number"
              value={phone}
              onChange={setPhone}
            />
            <Field
              icon={<Lock className="size-4" />}
              type={show ? "text" : "password"}
              placeholder="Password"
              value={password}
              onChange={setPassword}
              toggle={() => setShow((s) => !s)}
            />
            {isRegister && (
              <Field
                icon={<Lock className="size-4" />}
                type={show ? "text" : "password"}
                placeholder="Confirm password"
                value={confirm}
                onChange={setConfirm}
              />
            )}
            {isRegister && (
              <label className="flex items-start gap-2 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={agree}
                  onChange={(e) => setAgree(e.target.checked)}
                  className="mt-0.5 accent-[var(--primary)]"
                />
                <span>
                  I am 18 years old and agree to the{" "}
                  <span className="text-primary">Terms of Use</span>. Coins are virtual and have no
                  cash value.
                </span>
              </label>
            )}
            <Button type="submit" variant="hero" size="lg" className="mt-2 w-full" disabled={busy}>
              {busy ? "Please wait…" : isRegister ? "Register" : "Login"}
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              {isRegister ? "Already have an account? " : "Don't have an account? "}
              <button
                type="button"
                className="text-primary"
                onClick={() => openAuth(isRegister ? "login" : "register")}
              >
                {isRegister ? "Login" : "Register"}
              </button>
            </p>
            {isRegister && (
              <p className="mt-auto rounded-lg bg-muted px-3 py-2 text-center text-xs text-muted-foreground">
                🎁 New players get <span className="font-semibold text-gold">{bonus} free coins</span>
              </p>
            )}
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
