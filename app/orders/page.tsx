import type { Metadata } from "next";
import { Footer } from "@/components/landing/Footer";
import { OrdersWorkspace } from "@/components/orders/OrdersWorkspace";
import { BRAND_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: `My Orders — ${BRAND_NAME}`,
  description:
    "View your completed Brewpath mock orders and reorder any drink in one tap.",
};

export default function OrdersPage() {
  return (
    <>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-4 py-8 sm:px-6 sm:py-12">
        <OrdersWorkspace />
      </main>
      <Footer />
    </>
  );
}
