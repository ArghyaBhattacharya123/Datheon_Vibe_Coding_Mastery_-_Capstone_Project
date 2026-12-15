import type { Metadata } from "next";
import { CartWorkspace } from "@/components/cart/CartWorkspace";
import { Footer } from "@/components/landing/Footer";
import { BRAND_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: `My Cart — ${BRAND_NAME}`,
  description:
    "Customize every drink in your Brewpath cart and place a simulated café order.",
};

export default function CartPage() {
  return (
    <>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-4 py-8 sm:px-6 sm:py-12">
        <CartWorkspace />
      </main>
      <Footer />
    </>
  );
}
