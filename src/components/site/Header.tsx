import { Link } from "@tanstack/react-router";
import { Coins, Globe, Menu, RefreshCw, UserRound } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/lib/auth";
import { formatCoins } from "@/lib/brand";
import { useLang } from "@/lib/prefs";
import { SidebarNav } from "./SidebarNav";
import { Logo } from "./Logo";

export function Header() {
  const { user, profile, openAuth, refreshProfile, ready } = useAuth();
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useLang();
  const [spin, setSpin] = useState(false);

  return (
    <header className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b border-border bg-topbar/95 px-3 backdrop-blur md:px-5">
      <button
        className="text-foreground lg:hidden"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
      >
        <Menu className="size-6" />
      </button>
      <Logo className="lg:hidden" />
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 border-sidebar-border bg-sidebar p-0">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SheetDescription className="sr-only">Site navigation</SheetDescription>
          <SidebarNav onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="ml-auto flex items-center gap-2 md:ml-0 md:flex-1 md:justify-center">
        <DropdownMenu>
          <DropdownMenuTrigger className="hidden items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-xs md:flex">
            <Globe className="size-4 text-primary" />
            {lang === "en" ? "English" : "বাংলা"}
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onClick={() => setLang("en")}>English</DropdownMenuItem>
            <DropdownMenuItem onClick={() => setLang("bn")}>বাংলা</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex items-center gap-2">
        {!ready ? (
          <div className="h-8 w-32 animate-pulse rounded-full bg-surface-2" />
        ) : user ? (
          <>
            <div className="flex items-center gap-1.5 rounded-full border border-border bg-surface py-1 pl-2 pr-1 text-sm">
              <Coins className="size-4 text-gold" />
              <span className="font-semibold tabular-nums">{formatCoins(profile?.coins)}</span>
              <button
                onClick={async () => {
                  setSpin(true);
                  await refreshProfile();
                  setTimeout(() => setSpin(false), 500);
                }}
                className="flex size-6 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
                aria-label="Refresh balance"
              >
                <RefreshCw className={spin ? "size-3.5 animate-spin" : "size-3.5"} />
              </button>
            </div>
            <Button asChild variant="hero" size="sm" className="hidden sm:inline-flex">
              <Link to="/deposit">Deposit</Link>
            </Button>
            <Link
              to="/account"
              className="flex size-9 items-center justify-center rounded-full bg-gradient-gold text-background"
              aria-label="My account"
            >
              <UserRound className="size-5" />
            </Link>
          </>
        ) : (
          <>
            <Button variant="pillOutline" size="sm" onClick={() => openAuth("login")}>
              Login
            </Button>
            <Button variant="hero" size="sm" onClick={() => openAuth("register")}>
              Register
            </Button>
          </>
        )}
      </div>
    </header>
  );
}
