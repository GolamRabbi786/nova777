import { Link } from "@tanstack/react-router";
import {
  Crown,
  Download,
  Gift,
  HandCoins,
  Headphones,
  HelpCircle,
  Home,
  Megaphone,
  Wallet,
  ArrowDownToLine,
  Send,
  MessageCircle,
  Facebook,
} from "lucide-react";
import { Logo } from "./Logo";
import { cn } from "@/lib/utils";

const groups = [
  [{ to: "/", label: "Home", icon: Home }],
  [
    { to: "/vip", label: "VIP", icon: Crown },
    { to: "/rewards", label: "My Rebates", icon: HandCoins },
    { to: "/rewards", label: "My Rewards", icon: Gift },
  ],
  [
    { to: "/promotion", label: "Promotion", icon: Megaphone },
    { to: "/deposit", label: "Deposit", icon: Wallet },
    { to: "/withdrawal", label: "Withdrawal", icon: ArrowDownToLine },
    { to: "/support", label: "Help Center", icon: HelpCircle },
  ],
  [{ to: "/support", label: "APP Download", icon: Download }],
  [{ to: "/support", label: "Customer Service", icon: Headphones }],
] as const;

export function SidebarNav({
  onNavigate,
  className,
}: {
  onNavigate?: () => void;
  className?: string;
}) {
  return (
    <nav
      className={cn(
        "flex h-full flex-col gap-3 overflow-y-auto bg-sidebar p-3 text-sidebar-foreground scrollbar-none",
        className,
      )}
    >
      <div className="px-1 py-1">
        <Logo />
      </div>
      <Link
        to="/deposit"
        onClick={onNavigate}
        className="relative overflow-hidden rounded-xl bg-gradient-primary p-3 text-primary-foreground shadow-glow"
      >
        <p className="font-display text-lg leading-none">FREE COINS NOW!</p>
        <p className="mt-1 text-[11px] font-semibold uppercase opacity-90">Top up your wallet</p>
        <span className="absolute -right-2 -top-2 text-5xl opacity-80">🪙</span>
      </Link>
      <div className="grid grid-cols-2 gap-2">
        <Link
          to="/invite"
          onClick={onNavigate}
          className="rounded-xl bg-gradient-red p-2.5 text-brand-red-foreground"
        >
          <p className="font-display text-sm leading-tight">INVITE FRIENDS</p>
          <span className="text-xl">🤝</span>
        </Link>
        <Link
          to="/rewards"
          onClick={onNavigate}
          className="rounded-xl bg-tile-violet p-2.5 text-primary-foreground"
        >
          <p className="font-display text-sm leading-tight">PROMO CODE</p>
          <span className="text-xl">🎟️</span>
        </Link>
      </div>
      {groups.map((items, gi) => (
        <div key={gi} className="rounded-xl bg-sidebar-accent/50 p-1">
          {items.map((it) => (
            <Link
              key={it.label}
              to={it.to}
              onClick={onNavigate}
              activeOptions={{ exact: true }}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[status=active]:bg-sidebar-accent data-[status=active]:text-sidebar-primary"
            >
              <it.icon className="size-4 text-primary" />
              {it.label}
            </Link>
          ))}
        </div>
      ))}
      <div className="flex items-center justify-center gap-4 py-2">
        {[MessageCircle, Send, Facebook].map((Icon, i) => (
          <Link
            key={i}
            to="/support"
            onClick={onNavigate}
            className="flex size-9 items-center justify-center rounded-full bg-sidebar-accent text-primary hover:text-primary-glow"
            aria-label="Contact us"
          >
            <Icon className="size-4" />
          </Link>
        ))}
      </div>
    </nav>
  );
}
