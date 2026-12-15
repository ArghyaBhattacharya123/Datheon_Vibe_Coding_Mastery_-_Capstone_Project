"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Check, LogIn, LogOut, ReceiptText, ShoppingBag, User } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { GlassCard } from "@/components/ui/GlassCard";
import { signOutUser, useSupabaseUser } from "@/lib/auth";
import { CART_MILKS, getCartTotalCount, useCart } from "@/lib/cart";
import { fetchSupabaseOrders, ORDER_SIZES, ORDER_SWEETNESS } from "@/lib/orders";
import { saveUserPreferences, useUserPreferences } from "@/lib/preferences";

export function AccountWorkspace() {
  const router = useRouter();
  const { user } = useSupabaseUser();
  const prefs = useUserPreferences();
  const cartItems = useCart();
  const [orderCount, setOrderCount] = useState(0);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (!user) return;
    let active = true;
    fetchSupabaseOrders().then(({ data }) => {
      if (active) setOrderCount(data.length);
    });
    return () => {
      active = false;
    };
  }, [user]);

  function updatePref<K extends keyof typeof prefs>(
    key: K,
    value: (typeof prefs)[K],
  ) {
    saveUserPreferences({ ...prefs, [key]: value });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1200);
  }

  async function handleSignOut() {
    await signOutUser();
    router.push("/");
    router.refresh();
  }

  return (
    <section aria-labelledby="account-heading" className="reveal-up space-y-6">
      <div>
        <p className="text-xs font-medium uppercase tracking-widest text-accent-text">
          Profile &amp; Preferences
        </p>
        <h1
          id="account-heading"
          className="mt-1 font-serif text-3xl font-semibold tracking-tight text-fg sm:text-4xl"
        >
          My Account
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.35fr]">
        {/* User Profile Card */}
        <GlassCard padding="lg" className="flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center gap-3.5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-accent-border bg-accent-soft text-accent-text">
                <User className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="truncate font-serif text-2xl font-semibold text-fg">
                  {user ? user.name : "Guest Explorer"}
                </h2>
                <p className="truncate text-sm text-fg-muted">
                  {user ? user.email : "Not signed in"}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <Link
                href="/orders"
                className="rounded-2xl border border-border bg-bg-elevated p-3.5 transition-colors hover:border-accent-border"
              >
                <span className="flex items-center gap-1.5 text-xs font-medium text-fg-muted">
                  <ReceiptText className="h-3.5 w-3.5" aria-hidden="true" />
                  Past Orders
                </span>
                <span className="mt-1 block font-serif text-2xl font-semibold text-fg">
                  {orderCount}
                </span>
              </Link>
              <Link
                href="/cart"
                className="rounded-2xl border border-border bg-bg-elevated p-3.5 transition-colors hover:border-accent-border"
              >
                <span className="flex items-center gap-1.5 text-xs font-medium text-fg-muted">
                  <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                  In Cart
                </span>
                <span className="mt-1 block font-serif text-2xl font-semibold text-fg">
                  {getCartTotalCount(cartItems)}
                </span>
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 border-t border-border pt-4">
            {user ? (
              <Button variant="glass" size="sm" onClick={handleSignOut}>
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Sign Out</span>
              </Button>
            ) : (
              <Link
                href="/#tasting-club"
                className="inline-flex min-h-10 items-center gap-2 rounded-full border border-accent-border bg-accent px-4 py-2 text-sm font-medium text-accent-ink shadow-sm hover:bg-accent-hover"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Sign In / Register</span>
              </Link>
            )}
            <Link
              href="/explore"
              className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border bg-bg-elevated px-4 py-2 text-sm font-medium text-fg hover:border-accent-border"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>Coffee Book</span>
            </Link>
          </div>
        </GlassCard>

        {/* Saved Dietary & Barista Preferences */}
        <GlassCard padding="lg" className="space-y-5">
          <div className="flex items-center justify-between gap-2 border-b border-border pb-4">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-fg">
                Barista &amp; Dietary Preferences
              </h2>
              <p className="mt-0.5 text-xs text-fg-muted">
                Saved in your browser (<code className="text-fg">brewpath_preferences</code>).
              </p>
            </div>
            {savedNotice && (
              <span className="inline-flex items-center gap-1 rounded-full border border-accent-border bg-accent-soft px-3 py-1 text-xs font-medium text-accent-text">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Saved
              </span>
            )}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-fg-muted">
              Preferred Size
            </p>
            <div className="flex flex-wrap gap-2">
              {ORDER_SIZES.map((s) => (
                <Chip
                  key={s.id}
                  variant="outline"
                  selected={prefs.defaultSize === s.id}
                  onClick={() => updatePref("defaultSize", s.id)}
                >
                  {s.label}
                </Chip>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-fg-muted">
              Preferred Milk
            </p>
            <div className="flex flex-wrap gap-2">
              {CART_MILKS.map((m) => (
                <Chip
                  key={m}
                  variant="outline"
                  selected={prefs.defaultMilk === m}
                  onClick={() => updatePref("defaultMilk", m)}
                >
                  {m}
                </Chip>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-fg-muted">
              Preferred Sweetness
            </p>
            <div className="flex flex-wrap gap-2">
              {ORDER_SWEETNESS.map((sweet) => (
                <Chip
                  key={sweet}
                  variant="outline"
                  selected={prefs.defaultSweetness === sweet}
                  onClick={() => updatePref("defaultSweetness", sweet)}
                >
                  {sweet}
                </Chip>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-fg-muted">
              Dietary &amp; Allergen Flags
            </p>
            <div className="flex flex-wrap gap-2">
              <Chip
                variant="outline"
                selected={prefs.avoidDairy}
                onClick={() => updatePref("avoidDairy", !prefs.avoidDairy)}
              >
                Dairy-Free / Avoid Dairy
              </Chip>
              <Chip
                variant="outline"
                selected={prefs.avoidNuts}
                onClick={() => updatePref("avoidNuts", !prefs.avoidNuts)}
              >
                Avoid Tree Nuts
              </Chip>
              <Chip
                variant="outline"
                selected={prefs.avoidEggs}
                onClick={() => updatePref("avoidEggs", !prefs.avoidEggs)}
              >
                Avoid Egg
              </Chip>
            </div>
          </div>
        </GlassCard>
      </div>
    </section>
  );
}
