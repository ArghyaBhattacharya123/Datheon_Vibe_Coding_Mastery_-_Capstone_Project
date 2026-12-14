"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Coffee, LogOut, ShoppingBag, User } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { GlassCard } from "@/components/ui/GlassCard";
import { clearMockUser, useMockUser } from "@/lib/auth";
import { COFFEES } from "@/data/coffees";

export function ExploreWorkspaceBar() {
  const router = useRouter();
  const user = useMockUser();
  const displayName = user?.name ?? "Guest Explorer";

  function handleSignOut() {
    clearMockUser();
    router.push("/");
  }

  return (
    <GlassCard
      as="section"
      aria-label="Coffee discovery workspace status"
      padding="md"
      className="reveal-up"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-accent-border bg-accent-soft text-accent-text">
            <User className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-serif text-xl font-semibold text-fg">
                Welcome, {displayName}
              </p>
              <Chip variant="outline" className="text-xs">
                {user ? "Signed In" : "Guest Preview"}
              </Chip>
            </div>
            <p className="mt-0.5 text-sm text-fg-muted">
              Browse all {COFFEES.length} drinks or jump straight to custom ordering.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/order"
            className={buttonClasses({
              variant: "primary",
              size: "sm",
            })}
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span>Order Gateway</span>
          </Link>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleSignOut}
            className="border border-border bg-bg"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Sign Out</span>
          </Button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3 text-xs text-fg-muted">
        <Coffee className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
        <span>
          Tip: flip any drink card for roast &amp; ratio notes, or tap Order
          This Drink to customize it.
        </span>
      </div>
    </GlassCard>
  );
}
