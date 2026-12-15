import type { Metadata } from "next";
import { AccountWorkspace } from "@/components/account/AccountWorkspace";
import { Footer } from "@/components/landing/Footer";
import { BRAND_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: `My Account | ${BRAND_NAME}`,
  description:
    "View your Brewpath profile, local coffee preferences, and activity.",
};

export default function AccountPage() {
  return (
    <>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-4 py-8 sm:px-6 sm:py-12">
        <AccountWorkspace />
      </main>
      <Footer />
    </>
  );
}
