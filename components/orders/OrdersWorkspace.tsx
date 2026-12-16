"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Clock,
  ReceiptText,
  RotateCcw,
  ShoppingBag,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { CoffeeVisual } from "@/components/ui/CoffeeVisual";
import { GlassCard } from "@/components/ui/GlassCard";
import { COFFEES, type CoffeeEntry } from "@/data/coffees";
import { useSupabaseUser } from "@/lib/auth";
import { addToCart, type CartMilk } from "@/lib/cart";
import { fetchSupabaseOrders, formatInr, type SupabaseMockOrder } from "@/lib/orders";

function formatOrderTimestamp(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function OrdersWorkspace() {
  const router = useRouter();
  const { user, loading: authLoading } = useSupabaseUser();
  const [orders, setOrders] = useState<SupabaseMockOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reorderingId, setReorderingId] = useState<string | null>(null);

  const coffeeMap = useMemo(() => {
    const map = new Map<string, CoffeeEntry>();
    for (const c of COFFEES) {
      map.set(c.slug, c);
    }
    return map;
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/?redirectedFrom=%2Forders#auth-gateway");
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (authLoading || !user) return;
    let active = true;

    async function loadOrders() {
      const { data, error } = await fetchSupabaseOrders();
      if (!active) return;
      if (error) {
        setErrorMessage(error);
      } else {
        setOrders(data);
        setErrorMessage(null);
      }
      setLoading(false);
    }

    void loadOrders();
    return () => {
      active = false;
    };
  }, [authLoading, user]);

  function handleReorderToCart(order: SupabaseMockOrder) {
    setReorderingId(order.id);
    for (const line of order.items) {
      const matched = coffeeMap.get(line.slug);
      const milk: CartMilk =
        line.milk === "Soy" ? "Soy" : (line.milk as CartMilk);
      addToCart({
        slug: line.slug,
        name: matched?.name ?? line.slug,
        category: matched?.category ?? line.category,
        temperature:
          matched?.temperature ??
          (line.temperature === "Iced" ? "cold" : "hot"),
        quantity: line.quantity,
        size: line.size,
        milk,
        sweetness: line.sweetness,
        serveTemperature: line.temperature,
        baristaNote: line.baristaNote,
      });
    }
    router.push("/cart");
  }

  if (loading) {
    return (
      <GlassCard padding="lg">
        <p className="text-sm text-fg-muted">
          Loading your server-verified order history...
        </p>
      </GlassCard>
    );
  }

  if (orders.length === 0) {
    return (
      <section
        aria-labelledby="orders-empty-heading"
        className="mx-auto w-full max-w-2xl"
      >
        <GlassCard
          padding="lg"
          className="reveal-up flex flex-col items-center text-center"
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-full border border-accent-border bg-accent-soft text-accent-text">
            <ReceiptText className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1
            id="orders-empty-heading"
            className="mt-4 font-serif text-3xl font-semibold tracking-tight text-fg"
          >
            No orders placed yet
          </h1>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-fg-muted sm:text-base">
            Orders placed from your Cart or Order Gateway are validated and
            stored securely so you can reorder any lineup in one tap.
          </p>
          {errorMessage && (
            <p
              role="alert"
              className="mt-3 rounded-xl border border-danger-border bg-danger-soft px-3.5 py-2 text-xs font-medium text-danger"
            >
              {errorMessage}
            </p>
          )}
          <Link
            href="/explore"
            className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full border border-accent-border bg-accent px-6 py-2.5 text-sm font-medium text-accent-ink shadow-sm transition-colors hover:bg-accent-hover motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span>Explore the Coffee Book</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </GlassCard>
      </section>
    );
  }

  return (
    <section aria-labelledby="orders-heading" className="reveal-up space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-accent-text">
            Order History
          </p>
          <h1
            id="orders-heading"
            className="mt-1 font-serif text-3xl font-semibold tracking-tight text-fg sm:text-4xl"
          >
            My Orders ({orders.length})
          </h1>
          <p className="mt-1 text-sm text-fg-muted">
            Server-validated orders saved exclusively to your Brewpath account.
          </p>
        </div>

        <Link
          href="/cart"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border bg-bg-elevated px-4 py-1.5 text-sm font-medium text-fg transition-colors hover:border-accent-border motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ShoppingBag className="h-4 w-4" aria-hidden="true" />
          <span>Go to Cart</span>
        </Link>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-2xl border border-danger-border bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
        >
          {errorMessage}
        </div>
      )}

      <ul className="space-y-4">
        {orders.map((order) => {
          const isReordering = reorderingId === order.id;

          return (
            <li key={order.id}>
              <GlassCard padding="md" className="space-y-4">
                {/* Header bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Chip variant="accent" className="font-mono text-xs">
                      {order.order_code}
                    </Chip>
                    <Chip variant="outline" className="capitalize">
                      {order.status}
                    </Chip>
                    <span className="inline-flex items-center gap-1 text-xs text-fg-muted">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatOrderTimestamp(order.created_at)}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-serif text-xl font-semibold tabular-nums text-fg">
                      {formatInr(order.total_amount)}
                    </span>
                    <Button
                      type="button"
                      variant="primary"
                      size="xs"
                      disabled={isReordering}
                      onClick={() => handleReorderToCart(order)}
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isReordering ? "Adding..." : "Reorder"}</span>
                    </Button>
                  </div>
                </div>

                {/* Itemized lines */}
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {order.items.map((line, index) => {
                    const matched = coffeeMap.get(line.slug);
                    const displayName = matched?.name ?? line.slug;

                    return (
                      <li
                        key={`${order.id}-${line.slug}-${index}`}
                        className="flex items-center gap-3.5 rounded-2xl border border-border bg-bg-elevated p-3"
                      >
                        <CoffeeVisual
                          slug={line.slug}
                          category={matched?.category ?? line.category}
                          name={displayName}
                          size="sm"
                          className="mx-0 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <p className="truncate font-serif text-lg font-semibold text-fg">
                              {line.quantity} × {displayName}
                            </p>
                            <span className="shrink-0 text-xs font-semibold tabular-nums text-fg">
                              {formatInr(line.lineTotal)}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-fg-muted">
                            {line.size} ·{" "}
                            {line.milk === "None"
                              ? "No milk"
                              : `${line.milk} milk`}{" "}
                            · {line.sweetness} sweet · {line.temperature}
                          </p>
                          {line.baristaNote && (
                            <p className="mt-1 text-xs italic text-accent-text">
                              Note: {line.baristaNote}
                            </p>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </GlassCard>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
