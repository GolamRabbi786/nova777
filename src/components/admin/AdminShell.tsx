import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  Cable,
  ClipboardCheck,
  Wallet,
  Coins,
  Gamepad2,
  LayoutDashboard,
  LogOut,
  ExternalLink,
  Settings,
  TicketPercent,
  Users,
  History,
  Building2,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

export const ADMIN_NAV = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/admin/players", label: "Players", icon: Users },
  { to: "/admin/requests", label: "Coin Requests", icon: ClipboardCheck },
  { to: "/admin/withdrawals", label: "Withdrawals", icon: Wallet },
  { to: "/admin/coins", label: "Coin History", icon: Coins },
  { to: "/admin/turnover", label: "Coin Turnover", icon: Wallet },
  { to: "/admin/plays", label: "Game Plays", icon: History },
  { to: "/admin/games", label: "Games", icon: Gamepad2 },
  { to: "/admin/providers", label: "Providers", icon: Building2 },
  { to: "/admin/apis", label: "Game APIs", icon: Cable },
  { to: "/admin/promos", label: "Promo Codes", icon: TicketPercent },
  { to: "/admin/settings", label: "Site Settings", icon: Settings },
] as const;

export function AdminShell({ children }: { children: ReactNode }) {
  const { profile, signOut } = useAuth();
  const linkCls =
    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-sidebar-foreground transition hover:bg-sidebar-accent hover:text-sidebar-accent-foreground";
  const activeCls = "bg-sidebar-accent text-sidebar-accent-foreground font-semibold shadow-card";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        <div className="flex h-16 items-center gap-2 border-b border-sidebar-border px-5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-primary font-display text-sm text-primary-foreground shadow-glow">
            {BRAND.short}
          </span>
          <div className="leading-tight">
            <p className="font-display text-lg text-gradient-gold">{BRAND.name}</p>
            <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              Control room
            </p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {ADMIN_NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: "exact" in n && n.exact }}
              className={linkCls}
              activeProps={{ className: activeCls }}
            >
              <n.icon className="size-4 text-primary" />
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="space-y-1 border-t border-sidebar-border p-3">
          <Link to="/" className={linkCls}>
            <ExternalLink className="size-4" />
            View site
          </Link>
          <button onClick={() => void signOut()} className={cn(linkCls, "w-full")}>
            <LogOut className="size-4" />
            Log out
          </button>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-border bg-topbar/95 px-4 backdrop-blur lg:h-16 lg:px-8">
          <p className="font-display text-lg text-gradient-gold lg:hidden">{BRAND.name} Admin</p>
          <p className="hidden text-sm text-muted-foreground lg:block">
            Signed in as{" "}
            <span className="font-semibold text-foreground">{profile?.nickname || "Admin"}</span>
          </p>
          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="rounded-full border border-border px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground"
            >
              View site
            </Link>
            <button
              onClick={() => void signOut()}
              className="rounded-full bg-surface-2 px-3 py-1.5 text-xs text-foreground lg:hidden"
            >
              Log out
            </button>
          </div>
        </header>
        <nav className="sticky top-14 z-20 flex gap-1.5 overflow-x-auto border-b border-border bg-background/95 px-3 py-2 backdrop-blur scrollbar-none lg:hidden">
          {ADMIN_NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: "exact" in n && n.exact }}
              className="flex shrink-0 items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-xs text-muted-foreground"
              activeProps={{
                className: "!bg-gradient-primary !text-primary-foreground font-semibold",
              }}
            >
              <n.icon className="size-3.5" />
              {n.label}
            </Link>
          ))}
        </nav>
        <main className="mx-auto max-w-7xl px-4 py-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
