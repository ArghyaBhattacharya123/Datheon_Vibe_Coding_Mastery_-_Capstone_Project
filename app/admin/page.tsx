import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AdminDashboardWorkspace } from "@/components/admin/AdminDashboardWorkspace";
import { Footer } from "@/components/landing/Footer";
import { GlassCard } from "@/components/ui/GlassCard";
import { BRAND_NAME } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: `Admin Console | ${BRAND_NAME}`,
  description:
    "Single-admin management console for Brewpath user accounts, orders, and historical database cleanup.",
};

async function AdminServerGate() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const { data: isAdmin, error } = await supabase.rpc(
    "check_is_current_admin",
  );

  if (error || isAdmin !== true) {
    redirect("/");
  }

  return (
    <AdminDashboardWorkspace
      adminUserId={user.id}
      adminEmail={user.email ?? ""}
    />
  );
}

export default function AdminPage() {
  return (
    <>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-4 py-8 sm:px-6 sm:py-12">
        <Suspense
          fallback={
            <GlassCard padding="lg">
              <p className="text-sm text-fg-muted">
                Verifying Brewpath administrator access...
              </p>
            </GlassCard>
          }
        >
          <AdminServerGate />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
