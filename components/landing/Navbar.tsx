"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Menu, ShoppingBag } from "lucide-react";
import { SidebarDrawer } from "@/components/landing/SidebarDrawer";
import { SunToggle } from "@/components/theme/SunToggle";
import { useMockUser } from "@/lib/auth";
import { getCartTotalCount, useCart } from "@/lib/cart";
import { BRAND_NAME } from "@/lib/site";

export function Navbar() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const user = useMockUser();
  const cartItems = useCart();
  const cartCount = getCartTotalCount(cartItems);

  return (
    <>
      <header className="sticky top-0 z-40 w-full px-3 pt-3 sm:px-6 sm:pt-4">
        <nav
          aria-label="Primary navigation"
          className="liquid-glass mx-auto grid w-full max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-full px-3.5 py-2 sm:px-6 sm:py-2.5"
        >
          {/* Left: Hamburger menu button */}
          <div className="justify-self-start">
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-expanded={drawerOpen}
              aria-controls="brewpath-sidebar-drawer"
              aria-label="Open menu"
              className="relative inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-border bg-bg-elevated text-fg transition-colors hover:border-accent-border hover:bg-accent-soft motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
              {cartCount > 0 && (
                <span
                  aria-label={`${cartCount} items in cart`}
                  className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold leading-none text-accent-ink shadow-sm"
                >
                  {cartCount}
                </span>
              )}
            </button>
          </div>

          {/* Center: Classic Editorial Fraunces Masthead */}
          <Link
            href={user ? "/explore" : "/"}
            onClick={() => setDrawerOpen(false)}
            className="justify-self-center rounded-md px-2 py-0.5 font-serif text-xl font-semibold tracking-[0.04em] text-fg transition-colors hover:text-accent-text motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg sm:text-2xl"
          >
            {BRAND_NAME}
          </Link>

          {/* Right: Quick Cart icon link + SunToggle */}
          <div className="flex items-center gap-2 justify-self-end">
            <Link
              href="/cart"
              aria-label={
                cartCount > 0 ? `Open cart (${cartCount} items)` : "Open cart"
              }
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-bg-elevated text-fg transition-colors hover:border-accent-border hover:bg-accent-soft motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg sm:h-10 sm:w-10"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              {cartCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold leading-none text-accent-ink shadow-sm">
                  {cartCount}
                </span>
              )}
            </Link>
            <SunToggle />
          </div>
        </nav>
      </header>

      <SidebarDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        returnFocusRef={menuButtonRef}
      />
    </>
  );
}
