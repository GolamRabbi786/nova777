import { Link } from "@tanstack/react-router";
import {
  CalendarCheck,
  ChevronRight,
  Copy,
  Crown,
  Pencil,
  RefreshCw,
  UserRound,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { formatCoins } from "@/lib/brand";
import { cn } from "@/lib/utils";

export function Avatar({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "flex items-center justify-center rounded-full bg-gradient-gold text-background ring-4 ring-card",
        className,
      )}
    >
      <UserRound className="size-1/2" />
    </span>
  );
}

export function PlayerCard({
  variant = "account",
  children,
}: {
  variant?: "account" | "rewards";
  children?: React.ReactNode;
}) {
  const { profile, refreshProfile } = useAuth();
  const [spin, setSpin] = useState(false);
  if (!profile) return <div className="h-56 animate-pulse rounded-3xl bg-gradient-silver" />;

  const copy = async () => {
    await navigator.clipboard.writeText(profile.phone);
    toast.success("Copied");
  };
  const refresh = async () => {
    setSpin(true);
    await refreshProfile();
    setTimeout(() => setSpin(false), 500);
  };

  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-silver p-5 text-foreground shadow-card">
      <Crown className="pointer-events-none absolute -right-6 top-6 size-40 text-foreground/5" />
      <Link
        to="/rewards"
        className="absolute right-0 top-0 flex items-center gap-2 rounded-bl-3xl bg-gradient-red py-2 pl-6 pr-3 text-sm text-brand-red-foreground"
      >
        <CalendarCheck className="size-4" />
        Sign In
        <ChevronRight className="size-4" />
      </Link>
      <div className="mt-4 flex items-center gap-4">
        <Avatar className="size-20 shrink-0" />
        <div className="min-w-0 space-y-1">
          {variant === "account" && (
            <span className="inline-flex items-center gap-1 rounded-full bg-foreground/70 px-3 py-0.5 text-xs font-semibold text-card">
              <Crown className="size-3.5" /> VIP{profile.vip_level}
            </span>
          )}
          <p className="flex items-center gap-2 text-xl font-bold">
            {profile.phone}
            <button onClick={copy} aria-label="Copy phone number">
              <Copy className="size-4" />
            </button>
          </p>
          <p className="flex items-center gap-1 truncate text-sm text-muted-foreground">
            Nickname: {profile.nickname}
            <Link to="/profile" aria-label="Edit nickname">
              <Pencil className="size-3.5" />
            </Link>
          </p>
          {variant === "account" && (
            <p className="text-sm text-muted-foreground">
              Joined: {profile.created_at.slice(0, 10)}
            </p>
          )}
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between">
        <p className="text-2xl tabular-nums">🪙 {formatCoins(profile.coins)}</p>
        <button onClick={refresh} aria-label="Refresh balance" className="text-muted-foreground">
          <RefreshCw className={cn("size-6", spin && "animate-spin")} />
        </button>
      </div>
      {variant === "rewards" && (
        <div className="mt-3">
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-1 font-semibold">
              <Crown className="size-4" /> VIP{profile.vip_level}
            </span>
            <Link to="/vip" className="text-muted-foreground">
              Benefits ›
            </Link>
          </div>
          <div className="mt-2 h-1.5 rounded-full bg-foreground/15">
            <div className="h-full w-[8%] rounded-full bg-gradient-primary" />
          </div>
        </div>
      )}
      {children}
    </div>
  );
}
