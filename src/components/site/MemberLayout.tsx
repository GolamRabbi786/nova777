import type { ReactNode } from "react";
import { useRouter } from "@tanstack/react-router";
import { ChevronLeft, LogIn } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { BottomNav } from "./BottomNav";
import { cn } from "@/lib/utils";

export function MemberLayout({
  title,
  right,
  children,
  requireAuth = true,
  headerClassName,
  contentClassName,
}: {
  title: string;
  right?: ReactNode;
  children: ReactNode;
  requireAuth?: boolean;
  headerClassName?: string;
  contentClassName?: string;
}) {
  const router = useRouter();
  const { user, ready, openAuth } = useAuth();

  return (
    <div className="theme-member min-h-screen bg-background text-foreground">
      <header
        className={cn(
          "sticky top-0 z-30 grid h-14 grid-cols-[48px_1fr_auto] items-center bg-topbar px-2 text-topbar-foreground",
          headerClassName,
        )}
      >
        <button
          onClick={() =>
            window.history.length > 1 ? router.history.back() : router.navigate({ to: "/" })
          }
          className="flex size-10 items-center justify-center"
          aria-label="Back"
        >
          <ChevronLeft className="size-6" />
        </button>
        <h1 className="text-center text-lg font-bold">{title}</h1>
        <div className="flex min-w-10 justify-end gap-2 pr-1">{right}</div>
      </header>
      <main className={cn("mx-auto max-w-2xl pb-28 lg:pb-10", contentClassName)}>
        {requireAuth && ready && !user ? (
          <div className="m-4 flex flex-col items-center gap-3 rounded-2xl bg-card p-8 text-center shadow-sm">
            <LogIn className="size-10 text-primary" />
            <p className="font-semibold">Please log in to continue</p>
            <p className="text-sm text-muted-foreground">
              Your wallet, rewards and history are saved to your account.
            </p>
            <div className="flex gap-2">
              <Button variant="hero" onClick={() => openAuth("login")}>
                Login
              </Button>
              <Button variant="soft" onClick={() => openAuth("register")}>
                Register
              </Button>
            </div>
          </div>
        ) : requireAuth && !ready ? (
          <div className="m-4 h-40 animate-pulse rounded-2xl bg-card" />
        ) : (
          children
        )}
      </main>
      <BottomNav />
    </div>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="flex items-center gap-2 font-semibold">
        <span className="size-2 rounded-full bg-brand-red" />
        {children}
      </h2>
      {right}
    </div>
  );
}

export function EmptyState({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-info">
      <svg
        viewBox="0 0 120 90"
        className="h-24 w-32"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        aria-hidden
      >
        <path d="M25 50 L35 25 H85 L95 50 V78 H25 Z" strokeLinejoin="round" />
        <path d="M25 50 H48 a12 12 0 0 0 24 0 H95" strokeLinejoin="round" />
        <path d="M70 18 L95 8 L88 30 Z" fill="currentColor" stroke="none" />
        <path d="M60 40 q6 -14 22 -22" strokeDasharray="4 4" />
      </svg>
      <p className="text-xl">{text}</p>
    </div>
  );
}
