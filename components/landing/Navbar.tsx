"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Search, ShoppingBag, X } from "lucide-react";
import { SidebarDrawer } from "@/components/landing/SidebarDrawer";
import { SunToggle } from "@/components/theme/SunToggle";
import { useSupabaseUser } from "@/lib/auth";
import { getCartTotalCount, useCart } from "@/lib/cart";
import { setCoffeeSearchQuery, useCoffeeSearchQuery } from "@/lib/search";
import { BRAND_NAME } from "@/lib/site";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  const { user } = useSupabaseUser();
  const isSignedIn = Boolean(user?.signedIn);
  const cartItems = useCart();
  const cartCount = getCartTotalCount(cartItems);
  const searchQuery = useCoffeeSearchQuery();

  function handleSearchChange(nextValue: string) {
    setCoffeeSearchQuery(nextValue);
    if (!pathname.startsWith("/explore") && nextValue.trim().length > 0) {
      router.push(`/explore?q=${encodeURIComponent(nextValue.trim())}`);
    }
  }

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    if (!pathname.startsWith("/explore")) {
      router.push(
        trimmed ? `/explore?q=${encodeURIComponent(trimmed)}` : "/explore",
      );
    }
  }

  return (
    <>
      <header className="sticky top-0 z-40 w-full px-3 pt-3 sm:px-6 sm:pt-4">
        <nav
          aria-label="Primary navigation"
          className="liquid-glass mx-auto grid w-full max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-full px-3.5 py-2 sm:px-6 sm:py-2.5"
        >
          {/* Left: Hamburger button (signed in only) */}
          <div className="justify-self-start">
            {isSignedIn && (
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
            )}
          </div>

          {/* Center: Classic Editorial Fraunces Masthead */}
          <Link
            href={isSignedIn ? "/explore" : "/"}
            onClick={() => {
              setDrawerOpen(false);
              setMobileSearchOpen(false);
            }}
            className="justify-self-center rounded-md px-2 py-0.5 font-serif text-xl font-semibold tracking-[0.04em] text-fg transition-colors hover:text-accent-text motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg sm:text-2xl"
          >
            {BRAND_NAME}
          </Link>

          {/* Right: Search (desktop) / Search toggle (mobile) + Cart (signed in) + SunToggle */}
          <div className="flex items-center gap-1.5 justify-self-end sm:gap-2">
            {isSignedIn && (
              <>
                <form
                  role="search"
                  onSubmit={handleSearchSubmit}
                  className="relative hidden md:block"
                >
                  <label htmlFor="navbar-coffee-search" className="sr-only">
                    Search Coffee Book drinks
                  </label>
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-fg-muted"
                    aria-hidden="true"
                  />
                  <input
                    id="navbar-coffee-search"
                    type="search"
                    value={searchQuery}
                    onChange={(event) => handleSearchChange(event.target.value)}
                    placeholder="Search drink, flavor..."
                    className="h-9 w-44 rounded-full border border-border bg-bg-elevated pl-8 pr-8 text-xs text-fg placeholder:text-fg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg lg:w-56 lg:text-sm"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setCoffeeSearchQuery("")}
                      aria-label="Clear coffee search"
                      className="absolute right-1.5 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-fg-muted hover:bg-accent-soft hover:text-fg"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  )}
                </form>

                <button
                  type="button"
                  onClick={() => setMobileSearchOpen((prev) => !prev)}
                  aria-expanded={mobileSearchOpen}
                  aria-controls="navbar-mobile-search"
                  aria-label="Toggle coffee search"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-border bg-bg-elevated text-fg transition-colors hover:border-accent-border hover:bg-accent-soft motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:hidden"
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
                </button>

                <Link
                  href="/cart"
                  aria-label={
                    cartCount > 0
                      ? `Open cart (${cartCount} items)`
                      : "Open cart"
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
              </>
            )}

            <SunToggle />
          </div>
        </nav>

        {/* Mobile expandable compact search bar when signed in */}
        {isSignedIn && mobileSearchOpen && (
          <div
            id="navbar-mobile-search"
            className="liquid-glass mx-auto mt-2 w-full max-w-6xl rounded-full px-3 py-2 md:hidden"
          >
            <form role="search" onSubmit={handleSearchSubmit} className="relative">
              <label htmlFor="navbar-coffee-search-mobile" className="sr-only">
                Search Coffee Book drinks
              </label>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted"
                aria-hidden="true"
              />
              <input
                id="navbar-coffee-search-mobile"
                type="search"
                value={searchQuery}
                onChange={(event) => handleSearchChange(event.target.value)}
                placeholder="Search drink, flavor, or origin..."
                className="h-10 w-full rounded-full border border-border bg-bg-elevated pl-9 pr-9 text-sm text-fg placeholder:text-fg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setCoffeeSearchQuery("")}
                  aria-label="Clear coffee search"
                  className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-fg-muted hover:bg-accent-soft hover:text-fg"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </form>
          </div>
        )}
      </header>

      {isSignedIn && (
        <SidebarDrawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          returnFocusRef={menuButtonRef}
        />
      )}
    </>
  );
}
