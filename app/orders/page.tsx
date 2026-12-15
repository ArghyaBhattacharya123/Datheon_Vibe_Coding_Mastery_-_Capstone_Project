import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Footer } from "@/components/landing/Footer";
import { OrdersWorkspace } from "@/components/orders/OrdersWorkspace";
import { GlassCard } from "@/components/ui/GlassCard";
import { BRAND_NAME } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: `My Orders | ${BRAND_NAME}`,
  description:
    "View your server-validated Brewpath orders and reorder any customized drink lineup to your cart.",
};

async function OrdersServerGate() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/?redirectedFrom=%2Forders#auth-gateway");
  }

  return <OrdersWorkspace />;
}

export default function OrdersPage() {
  return (
    <>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-4 py-8 sm:px-6 sm:py-12">
        <Suspense
          fallback={
            <GlassCard padding="lg">
              <p className="text-sm text-fg-muted">
                Loading your Brewpath orders...
              </p>
            </GlassCard>
          }
        >
          <OrdersServerGate />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
