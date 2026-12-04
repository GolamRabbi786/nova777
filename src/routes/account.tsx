import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  AtSign,
  ClipboardList,
  Coins,
  Dices,
  FileDown,
  FileText,
  FileUp,
  Gift,
  Headphones,
  History,
  LogOut,
  MessageSquareText,
  ShieldCheck,
  Smartphone,
  Trophy,
  UserPlus,
  UserRound,
} from "lucide-react";
import { MemberLayout } from "@/components/site/MemberLayout";
import { PlayerCard } from "@/components/site/PlayerCard";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { BRAND } from "@/lib/brand";

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [
      { title: `My Account — ${BRAND.name}` },
      { name: "description", content: "Your wallet, rewards, history and settings in one place." },
      { property: "og:title", content: `My Account — ${BRAND.name}` },
      {
        property: "og:description",
        content: "Your wallet, rewards, history and settings in one place.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AccountPage,
});

type MemberPath =
  | "/rewards"
  | "/bet-history"
  | "/transactions"
  | "/profile"
  | "/security"
  | "/invite"
  | "/support"
  | "/install"
  | "/coin-requests";
type Item = {
  label: string;
  icon: typeof Trophy;
  to: MemberPath;
  search?: { tab: "all" | "topup" | "bonus" | "withdraw" };
  badge?: number;
};

const items: Item[] = [
  { label: "My Rewards", icon: Trophy, to: "/rewards" },
  { label: "Coin Requests", icon: ClipboardList, to: "/coin-requests" },
  { label: "Bet History", icon: Dices, to: "/bet-history" },
  { label: "Profit And Loss", icon: FileText, to: "/bet-history" },
  { label: "Deposit Record", icon: FileUp, to: "/transactions", search: { tab: "topup" } },
  { label: "Withdrawal Record", icon: FileDown, to: "/transactions", search: { tab: "withdraw" } },
  { label: "Transaction History", icon: History, to: "/transactions", search: { tab: "all" } },
  { label: "My Account", icon: UserRound, to: "/profile" },
  { label: "Security Center", icon: ShieldCheck, to: "/security" },
  { label: "Invite Friends", icon: UserPlus, to: "/invite" },
  { label: "Mission", icon: Gift, to: "/rewards", badge: 1 },
  { label: "Rebate", icon: Coins, to: "/rewards" },
  { label: "Internal Message", icon: AtSign, to: "/support" },
  { label: "Suggestion", icon: MessageSquareText, to: "/support" },
  { label: "Download APP", icon: Smartphone, to: "/install" },
  { label: "Customer Service", icon: Headphones, to: "/support" },
];

function AccountPage() {
  const { signOut } = useAuth();
  const navigate = useNavigate();

  return (
    <MemberLayout title="My Account">
      <div className="p-4">
        <PlayerCard>
          <div className="mt-4 grid grid-cols-3 gap-2">
            <Button asChild variant="soft" size="lg">
              <Link to="/deposit">Deposit</Link>
            </Button>
            <Button asChild variant="soft" size="lg">
              <Link to="/withdrawal">Withdrawal</Link>
            </Button>
            <Button
              asChild
              variant="soft"
              size="lg"
              className="whitespace-normal text-xs leading-tight"
            >
              <Link to="/profile">Bank Account</Link>
            </Button>
          </div>
        </PlayerCard>

        <div className="mt-8 flex items-center gap-3">
          <span className="rounded-full bg-muted px-4 py-1 text-sm">Member Center</span>
          <span className="h-px flex-1 bg-border" />
        </div>

        <div className="mt-5 grid grid-cols-4 gap-x-2 gap-y-6">
          {items.map((it) => (
            <Link
              key={it.label}
              to={it.to}
              search={(it.search ?? {}) as never}
              className="flex flex-col items-center gap-2 text-center"
            >
              <span className="relative flex size-14 items-center justify-center rounded-full bg-peach text-peach-foreground">
                <it.icon className="size-7" strokeWidth={1.5} />
                {it.badge && (
                  <span className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-brand-red text-[11px] text-brand-red-foreground">
                    {it.badge}
                  </span>
                )}
              </span>
              <span className="text-xs leading-tight text-muted-foreground">{it.label}</span>
            </Link>
          ))}
          <button
            onClick={async () => {
              await signOut();
              navigate({ to: "/" });
            }}
            className="flex flex-col items-center gap-2 text-center"
          >
            <span className="flex size-14 items-center justify-center rounded-full bg-peach text-peach-foreground">
              <LogOut className="size-7" strokeWidth={1.5} />
            </span>
            <span className="text-xs leading-tight text-muted-foreground">Logout</span>
          </button>
        </div>
      </div>
    </MemberLayout>
  );
}
