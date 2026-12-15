import { Suspense } from "react";
import type { Metadata } from "next";
import { Footer } from "@/components/landing/Footer";
import { OrderGateway } from "@/components/order/OrderGateway";
import { GlassCard } from "@/components/ui/GlassCard";
import { BRAND_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: `Order Gateway | ${BRAND_NAME}`,
  description:
    "Customize size, milk, sweetness, and temperature for any drink from the Brewpath Coffee Book.",
};

export default function OrderPage() {
  return (
    <>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-12 px-4 py-8 sm:px-6 sm:py-12">
        <Suspense
          fallback={
            <GlassCard padding="lg">
              <p className="text-sm text-fg-muted">Loading order gateway...</p>
            </GlassCard>
          }
        >
          <OrderGateway />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
