import type { ReactNode } from "react";
import { Header } from "./Header";
import { SidebarNav } from "./SidebarNav";
import { BottomNav } from "./BottomNav";
import { Footer } from "./Footer";
import { FloatingContacts } from "./FloatingContacts";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 border-r border-sidebar-border lg:block">
        <SidebarNav />
      </aside>
      <div className="lg:pl-60">
        <Header />
        <main className="mx-auto max-w-[1400px] px-3 pb-6 pt-3 md:px-5">{children}</main>
        <Footer />
      </div>
      <FloatingContacts />
      <BottomNav />
    </div>
  );
}
