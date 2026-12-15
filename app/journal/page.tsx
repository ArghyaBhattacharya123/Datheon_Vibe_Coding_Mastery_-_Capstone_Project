import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { BrewJournalWorkspace } from "@/components/journal/BrewJournalWorkspace";
import { Footer } from "@/components/landing/Footer";
import { GlassCard } from "@/components/ui/GlassCard";
import { BRAND_NAME } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: `Brew Journal | ${BRAND_NAME}`,
  description:
    "Track your personal tasting notes, 1–5 star ratings, and favorite pours synced in real time.",
};

async function JournalServerGate() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/?redirectedFrom=%2Fjournal#auth-gateway");
  }

  return (
    <BrewJournalWorkspace
      initialUserId={user.id}
      initialUserEmail={user.email ?? ""}
    />
  );
}

export default function JournalPage() {
  return (
    <>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-4 py-8 sm:px-6 sm:py-12">
        <Suspense
          fallback={
            <GlassCard padding="lg">
              <p className="text-sm text-fg-muted">
                Loading your Personal Brew Journal...
              </p>
            </GlassCard>
          }
        >
          <JournalServerGate />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
