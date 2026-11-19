import { Link } from "@tanstack/react-router";
import { Gift, Home, Megaphone, UserRound, Wallet } from "lucide-react";

const items = [
  { to: "/", label: "Home", icon: Home },
  { to: "/promotion", label: "Promotion", icon: Megaphone },
  { to: "/deposit", label: "Deposit", icon: Wallet, center: true },
  { to: "/rewards", label: "Rewards", icon: Gift },
  { to: "/account", label: "Account", icon: UserRound },
] as const;

export function BottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-topbar/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      {items.map((it) => (
        <Link
          key={it.label}
          to={it.to}
          activeOptions={{ exact: true }}
          className="group flex flex-col items-center gap-0.5 py-2 text-[11px] text-muted-foreground data-[status=active]:text-primary"
        >
          {"center" in it ? (
            <span className="-mt-6 flex size-12 items-center justify-center rounded-full bg-gradient-primary text-primary-foreground shadow-glow ring-4 ring-background">
              <it.icon className="size-5" />
            </span>
          ) : (
            <it.icon className="size-5" />
          )}
          {it.label}
        </Link>
      ))}
    </nav>
  );
}
