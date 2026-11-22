import { createFileRoute, Outlet } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { useAuth } from "@/lib/auth";
import { useIsAdmin } from "@/lib/admin";
import { BRAND } from "@/lib/brand";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: `Admin Panel — ${BRAND.name}` },
      { name: "description", content: `Manage players, coins, games and game APIs for ${BRAND.name}.` },
      { property: "og:title", content: `Admin Panel — ${BRAND.name}` },
      { property: "og:description", content: `Manage players, coins, games and game APIs for ${BRAND.name}.` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminLayout,
});

function AdminLayout() {
  const { user, profile } = useAuth();
  const { isAdmin, loading } = useIsAdmin();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-topbar">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }
  if (!user || !isAdmin) return <AdminLogin signedInAs={user ? profile?.phone : null} />;
  return (
    <AdminShell>
      <Outlet />
    </AdminShell>
  );
}
