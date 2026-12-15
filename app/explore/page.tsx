import { Suspense } from "react";
import type { Metadata } from "next";
import { AiBaristaCard } from "@/components/menu/AiBaristaCard";
import { Footer } from "@/components/landing/Footer";
import { CoffeeBook } from "@/components/menu/CoffeeBook";
import { GlassCard } from "@/components/ui/GlassCard";
import { BRAND_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: `Coffee Book & Discovery | ${BRAND_NAME}`,
  description:
    "Flip through 111 classic, cold, and spirited coffee drinks and jump directly into custom ordering.",
};

export default function ExplorePage() {
  return (
    <>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-12 px-4 py-8 sm:gap-14 sm:px-6 sm:py-12">
        <Suspense
          fallback={
            <GlassCard padding="lg" className="min-h-[820px]">
              <p className="text-sm text-fg-muted">Opening Coffee Book...</p>
            </GlassCard>
          }
        >
          <CoffeeBook />
        </Suspense>
        <AiBaristaCard />
      </main>
      <Footer />
    </>
  );
}
