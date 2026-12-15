"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock, ReceiptText, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { CoffeeVisual } from "@/components/ui/CoffeeVisual";
import { GlassCard } from "@/components/ui/GlassCard";
import { COFFEES } from "@/data/coffees";
import { addToCart } from "@/lib/cart";
import { useMockOrders, type MockOrder } from "@/lib/orders";

export function OrdersWorkspace() {
  const orders = useMockOrders();
  const [addedOrderId, setAddedOrderId] = useState<string | null>(null);

  function handleReorderToCart(order: MockOrder) {
    const matched = COFFEES.find((c) => c.slug === order.drinkSlug);
    addToCart({
      slug: order.drinkSlug,
      name: matched?.name ?? order.drinkName.replace(/ ×\d+$/, ""),
      category: order.category,
      temperature: matched?.temperature ?? (order.temperature === "Iced" ? "cold" : "hot"),
      size: order.size,
      milk: order.milk,
      sweetness: order.sweetness,
      serveTemperature: order.temperature,
      baristaNote: order.baristaNote,
    });
    setAddedOrderId(order.orderId);
    setTimeout(() => setAddedOrderId(null), 1200);
  }

  if (orders.length === 0) {
    return (
      <section aria-labelledby="orders-empty-heading" className="mx-auto w-full max-w-2xl">
        <GlassCard padding="lg" className="reveal-up flex flex-col items-center text-center">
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
            Completed orders from your cart or Order Gateway appear here so you
            can reorder any favorite with one tap.
          </p>
          <Link
            href="/explore"
            className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full border border-accent-border bg-accent px-6 py-2.5 text-sm font-medium text-accent-ink shadow-sm transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
            Mock order history saved locally in{" "}
            <code className="text-fg">brewpath_mock_orders</code>.
          </p>
        </div>

        <Link
          href="/cart"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border bg-bg-elevated px-4 py-1.5 text-sm font-medium text-fg hover:border-accent-border"
        >
          <ShoppingBag className="h-4 w-4" aria-hidden="true" />
          <span>Go to Cart</span>
        </Link>
      </div>

      <ul className="space-y-4">
        {orders.map((order) => {
          const isAdded = addedOrderId === order.orderId;
          return (
            <li key={`${order.orderId}-${order.createdAt}`}>
              <GlassCard
                padding="md"
                className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-4">
                  <CoffeeVisual
                    slug={order.drinkSlug}
                    category={order.category}
                    name={order.drinkName}
                    size="sm"
                    className="mx-0"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Chip variant="accent" className="font-mono text-[11px]">
                        {order.orderId}
                      </Chip>
                      <span className="inline-flex items-center gap-1 text-xs text-fg-muted">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {order.prepTime}
                      </span>
                    </div>
                    <h2 className="mt-1 font-serif text-xl font-semibold text-fg">
                      {order.drinkName}
                    </h2>
                    <p className="mt-0.5 text-xs text-fg-muted sm:text-sm">
                      {order.size} · {order.milk} Milk · {order.sweetness}{" "}
                      Sweetness · {order.temperature}
                    </p>
                    {order.baristaNote && (
                      <p className="mt-1 text-xs italic text-accent-text">
                        Note: {order.baristaNote}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                  <span className="font-serif text-xl font-semibold text-fg">
                    ${order.totalPrice.toFixed(2)}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="glass"
                      size="xs"
                      onClick={() => handleReorderToCart(order)}
                      className={
                        isAdded
                          ? "border-accent-border bg-accent-soft text-accent-text"
                          : ""
                      }
                    >
                      {isAdded ? (
                        <span>Added ✓</span>
                      ) : (
                        <>
                          <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Add to Cart</span>
                        </>
                      )}
                    </Button>
                    <Link
                      href={`/order?drink=${encodeURIComponent(order.drinkSlug)}`}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-accent-border bg-accent px-3.5 py-1.5 text-xs font-medium text-accent-ink shadow-sm hover:bg-accent-hover sm:text-sm"
                    >
                      <span>Reorder</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </GlassCard>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
