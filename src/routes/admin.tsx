import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { LockKeyhole, ShieldCheck } from "lucide-react";
import { MemberLayout } from "@/components/site/MemberLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { BRAND } from "@/lib/brand";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: `Admin — ${BRAND.name}` },
      { name: "description", content: "Site administration." },
      { property: "og:title", content: `Admin — ${BRAND.name}` },
      { property: "og:description", content: "Site administration." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const { user } = useAuth();
  const { data: isAdmin, isLoading } = useQuery({
    queryKey: ["is-admin", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("role", "admin")
        .maybeSingle();
      if (error) throw error;
      return !!data;
    },
  });

  return (
    <MemberLayout title="Admin Panel">
      <div className="m-4 flex flex-col items-center gap-3 rounded-2xl bg-card p-8 text-center shadow-sm">
        {isLoading ? (
          <div className="h-24 w-full animate-pulse rounded-xl bg-muted" />
        ) : isAdmin ? (
          <>
            <ShieldCheck className="size-12 text-success" />
            <p className="text-lg font-semibold">Welcome, admin</p>
            <p className="text-sm text-muted-foreground">The admin tools are being built next.</p>
          </>
        ) : (
          <>
            <LockKeyhole className="size-12 text-brand-red" />
            <p className="text-lg font-semibold">Admins only</p>
            <p className="text-sm text-muted-foreground">This area is for site administrators.</p>
          </>
        )}
        <Button asChild variant="soft">
          <Link to="/">Back to home</Link>
        </Button>
      </div>
    </MemberLayout>
  );
}
