import type { ReactNode } from "react";
import { Wrench } from "lucide-react";
import { Header } from "./Header";
import { SidebarNav } from "./SidebarNav";
import { BottomNav } from "./BottomNav";
import { Footer } from "./Footer";
import { FloatingContacts } from "./FloatingContacts";
import { useSiteSettings } from "@/lib/site-settings";
import { useIsAdmin } from "@/lib/admin";

export function AppShell({ children }: { children: ReactNode }) {
  const settings = useSiteSettings();
  const { isAdmin } = useIsAdmin();
  const paused = settings.maintenance && !isAdmin;
  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 border-r border-sidebar-border lg:block">
        <SidebarNav />
      </aside>
      <div className="lg:pl-60">
        <Header />
        {settings.maintenance && isAdmin && (
          <p className="bg-brand-red px-4 py-1.5 text-center text-xs font-semibold text-brand-red-foreground">
            Maintenance mode is on — players cannot open games. Only admins see the site normally.
          </p>
        )}
        <main className="mx-auto max-w-[1400px] px-3 pb-6 pt-3 md:px-5">
          {paused ? (
            <div className="mx-auto mt-16 flex max-w-md flex-col items-center gap-4 rounded-2xl bg-card p-8 text-center shadow-card">
              <span className="flex size-16 items-center justify-center rounded-full bg-gradient-primary text-primary-foreground shadow-glow">
                <Wrench className="size-8" />
              </span>
              <h1 className="font-display text-2xl text-gradient-gold">Under maintenance</h1>
              <p className="text-sm text-muted-foreground">{settings.maintenance_message}</p>
            </div>
          ) : (
            children
          )}
        </main>
        <Footer />
      </div>
      <FloatingContacts />
      <BottomNav />
    </div>
  );
}
