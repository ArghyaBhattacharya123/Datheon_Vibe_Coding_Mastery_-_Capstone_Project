"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  BookOpen,
  Compass,
  LogIn,
  LogOut,
  NotebookPen,
  ReceiptText,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  User,
  X,
} from "lucide-react";
import { resolveAdminStatusOnClient } from "@/lib/admin";
import { signOutUser, useSupabaseUser } from "@/lib/auth";
import { getCartTotalCount, useCart } from "@/lib/cart";
import { cn } from "@/lib/cn";
import { BRAND_NAME } from "@/lib/site";

interface SidebarDrawerProps {
  open: boolean;
  onClose: () => void;
  returnFocusRef: RefObject<HTMLButtonElement | null>;
}

export function SidebarDrawer({
  open,
  onClose,
  returnFocusRef,
}: SidebarDrawerProps) {
  const pathname = usePathname();
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion() ?? false;
  const { user } = useSupabaseUser();
  const [isAdmin, setIsAdmin] = useState(false);
  const cartItems = useCart();
  const cartCount = getCartTotalCount(cartItems);

  useEffect(() => {
    let active = true;
    if (!user) {
      Promise.resolve().then(() => {
        if (active) setIsAdmin(false);
      });
      return () => {
        active = false;
      };
    }

    void resolveAdminStatusOnClient().then((ok) => {
      if (active) setIsAdmin(ok);
    });
    return () => {
      active = false;
    };
  }, [user]);

  const drawerRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const rafId = requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        returnFocusRef.current?.focus();
        return;
      }

      if (event.key === "Tab" && drawerRef.current) {
        const focusables = drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose, returnFocusRef]);

  function handleClose() {
    onClose();
    requestAnimationFrame(() => {
      returnFocusRef.current?.focus();
    });
  }

  async function handleSignOut() {
    await signOutUser();
    onClose();
    router.push("/");
    router.refresh();
  }

  const primaryLinks = [
    { label: "Overview / Story", href: "/", icon: Compass },
    { label: "Coffee Book", href: "/explore", icon: BookOpen },
    {
      label: "My Cart",
      href: "/cart",
      icon: ShoppingBag,
      badge: cartCount > 0 ? String(cartCount) : undefined,
    },
    { label: "Order Gateway", href: "/order", icon: SlidersHorizontal },
  ];

  const accountLinks = [
    ...(isAdmin
      ? [{ label: "Admin Dashboard", href: "/admin", icon: ShieldCheck }]
      : []),
    { label: "Brew Journal", href: "/journal", icon: NotebookPen },
    { label: "My Account", href: "/account", icon: User },
    { label: "My Orders", href: "/orders", icon: ReceiptText },
  ];

  return (
    <AnimatePresence>
      {open && (
        <div
          id="brewpath-sidebar-drawer"
          className="fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Brewpath navigation and account menu"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0.12 : 0.22 }}
            onClick={handleClose}
            aria-hidden="true"
            className="fixed inset-0 bg-bg/65 backdrop-blur-sm"
          />

          {/* Slide-out left drawer */}
          <motion.aside
            ref={drawerRef}
            initial={prefersReducedMotion ? { opacity: 0 } : { x: "-100%" }}
            animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { x: "-100%" }}
            transition={
              prefersReducedMotion
                ? { duration: 0.14 }
                : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
            }
            className="liquid-glass relative z-10 flex h-full w-[min(320px,88vw)] flex-col justify-between overflow-y-auto border-r border-border p-5 shadow-2xl"
          >
            <div>
              {/* Drawer top bar */}
              <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
                <span className="font-serif text-lg font-semibold tracking-[0.04em] text-fg">
                  {BRAND_NAME}
                </span>
                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={handleClose}
                  aria-label="Close menu"
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-border bg-bg-elevated text-fg transition-colors hover:border-accent-border hover:bg-accent-soft motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* User Profile Header */}
              <div className="mt-4 rounded-2xl border border-border bg-bg-elevated p-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-accent-border bg-accent-soft text-accent-text">
                    <User className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-serif text-base font-semibold text-fg">
                      {user ? user.name : "Guest Explorer"}
                    </p>
                    <p className="truncate text-xs text-fg-muted">
                      {user ? user.email : "Guest session"}
                    </p>
                  </div>
                </div>
                {!user && (
                  <Link
                    href="/#tasting-club"
                    onClick={onClose}
                    className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-accent-border bg-accent-soft px-3 py-2 text-xs font-medium text-accent-text transition-colors hover:bg-accent hover:text-accent-ink motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sign In / Register</span>
                  </Link>
                )}
              </div>

              {/* Primary Navigation */}
              <div className="mt-5">
                <p className="px-2 text-[11px] font-semibold uppercase tracking-widest text-fg-muted">
                  Explore
                </p>
                <ul className="mt-2 flex flex-col gap-1">
                  {primaryLinks.map((item) => {
                    const isActive =
                      item.href === "/"
                        ? pathname === "/"
                        : pathname.startsWith(item.href);
                    const Icon = item.icon;
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={onClose}
                          aria-current={isActive ? "page" : undefined}
                          className={cn(
                            "flex min-h-11 items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
                            isActive
                              ? "border border-accent-border bg-accent-soft text-accent-text"
                              : "border border-transparent text-fg hover:bg-accent-soft",
                          )}
                        >
                          <span className="flex items-center gap-3">
                            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>{item.label}</span>
                          </span>
                          {item.badge && (
                            <span className="rounded-full border border-accent-border bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-ink">
                              {item.badge}
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* Account & Activity */}
              <div className="mt-5 border-t border-border pt-4">
                <p className="px-2 text-[11px] font-semibold uppercase tracking-widest text-fg-muted">
                  Account &amp; Activity
                </p>
                <ul className="mt-2 flex flex-col gap-1">
                  {accountLinks.map((item) => {
                    const isActive = pathname.startsWith(item.href);
                    const Icon = item.icon;
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={onClose}
                          aria-current={isActive ? "page" : undefined}
                          className={cn(
                            "flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
                            isActive
                              ? "border border-accent-border bg-accent-soft text-accent-text"
                              : "border border-transparent text-fg hover:bg-accent-soft",
                          )}
                        >
                          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{item.label}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>

            {/* Footer Action */}
            <div className="mt-6 border-t border-border pt-4">
              <button
                type="button"
                onClick={handleSignOut}
                className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-border bg-bg-elevated px-4 py-2 text-sm font-medium text-fg transition-colors hover:border-accent-border hover:bg-accent-soft hover:text-accent-text motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
