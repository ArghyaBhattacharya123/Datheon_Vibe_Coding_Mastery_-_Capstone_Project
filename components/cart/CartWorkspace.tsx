"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  LogIn,
  Minus,
  Plus,
  ShoppingBag,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { CoffeeVisual } from "@/components/ui/CoffeeVisual";
import { GlassCard } from "@/components/ui/GlassCard";
import { COFFEE_CHAPTERS, COFFEES, type CoffeeEntry } from "@/data/coffees";
import {
  CART_MILKS,
  addToCart,
  calculateCartItemUnitPrice,
  clearCart,
  decrementCartItem,
  getCartTotalCount,
  removeFromCart,
  updateCartItemCustomization,
  useCart,
  type CartItem,
} from "@/lib/cart";
import {
  ORDER_SIZES,
  ORDER_SWEETNESS,
  ORDER_TEMPERATURES,
  PLANT_MILK_SURCHARGE_INR,
  estimatePrepTime,
  formatInr,
  placeSupabaseOrder,
  type OrderMilk,
  type SupabaseMockOrder,
} from "@/lib/orders";

export function CartWorkspace() {
  const cartItems = useCart();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const idempotencyKeyRef = useRef<string | null>(null);
  const [isPlacing, setIsPlacing] = useState(false);

  useEffect(() => {
    idempotencyKeyRef.current = crypto.randomUUID();
  }, []);
  const [authPrompt, setAuthPrompt] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<SupabaseMockOrder | null>(
    null,
  );

  const coffeeMap = useMemo(() => {
    const map = new Map<string, CoffeeEntry>();
    for (const c of COFFEES) {
      map.set(c.slug, c);
    }
    return map;
  }, []);

  const totalCount = getCartTotalCount(cartItems);
  const subtotal = cartItems.reduce(
    (sum, item) => sum + calculateCartItemUnitPrice(item) * item.quantity,
    0,
  );

  function mutateCart(action: () => void) {
    action();
    idempotencyKeyRef.current = crypto.randomUUID();
    setAuthPrompt(false);
    setOrderError(null);
  }

  function handleToggleExpand(item: CartItem) {
    setExpandedId((prev) => (prev === item.id ? null : item.id));
  }

  async function handlePlaceCartOrder() {
    if (isPlacing || cartItems.length === 0) return;

    setIsPlacing(true);
    setAuthPrompt(false);
    setOrderError(null);

    const payload = cartItems.map((item) => ({
      slug: item.slug,
      quantity: item.quantity,
      size: item.size,
      milk: item.milk as OrderMilk,
      sweetness: item.sweetness,
      serveTemperature: item.serveTemperature,
      baristaNote: item.baristaNote.trim(),
    }));

    const activeKey = idempotencyKeyRef.current ?? crypto.randomUUID();
    idempotencyKeyRef.current = activeKey;

    const result = await placeSupabaseOrder(activeKey, payload);
    setIsPlacing(false);

    if (result.unauthenticated) {
      setAuthPrompt(true);
      return;
    }

    if (result.error || !result.data) {
      setOrderError(
        result.error ?? "Unable to submit cart order right now. Please try again.",
      );
      return;
    }

    clearCart();
    idempotencyKeyRef.current = crypto.randomUUID();
    setPlacedOrder(result.data);
  }

  if (placedOrder) {
    return (
      <section
        aria-labelledby="cart-receipt-heading"
        className="mx-auto w-full max-w-3xl"
      >
        <GlassCard padding="lg" className="reveal-up space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-accent-border bg-accent-soft text-accent-text">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Chip variant="accent" className="font-mono">
                    {placedOrder.order_code}
                  </Chip>
                  <Chip variant="outline" className="capitalize">
                    {placedOrder.status}
                  </Chip>
                </div>
                <h1
                  id="cart-receipt-heading"
                  className="mt-2 font-serif text-3xl font-semibold tracking-tight text-fg sm:text-4xl"
                >
                  Your drinks are queued
                </h1>
                <p className="mt-1 text-sm text-fg-muted">
                  Server-verified order saved to your Tasting Room history.
                </p>
              </div>
            </div>
          </div>

          <ul className="space-y-3">
            {placedOrder.items.map((line, index) => {
              const matched = coffeeMap.get(line.slug);
              const displayName = matched?.name ?? line.slug;

              return (
                <li
                  key={`${placedOrder.id}-${line.slug}-${index}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-bg-elevated p-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-serif text-lg font-semibold text-fg">
                        {line.quantity} × {displayName}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-fg-muted">
                      {line.size} ·{" "}
                      {line.milk === "None"
                        ? "No milk"
                        : `${line.milk} milk`}{" "}
                      · {line.sweetness} sweetness · {line.temperature}
                    </p>
                    {line.baristaNote && (
                      <p className="mt-1 text-xs italic text-fg-muted">
                        Note: &ldquo;{line.baristaNote}&rdquo;
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-4 text-sm font-medium text-fg">
                    <span className="inline-flex items-center gap-1 text-xs text-fg-muted">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {estimatePrepTime(line.category)}
                    </span>
                    <span className="tabular-nums">
                      {formatInr(line.lineTotal)}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <span className="text-sm font-medium text-fg-muted">
              Server-Verified Total
            </span>
            <span className="font-serif text-2xl font-semibold tabular-nums text-fg">
              {formatInr(placedOrder.total_amount)}
            </span>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/orders"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-accent-border bg-accent px-5 py-2.5 text-sm font-medium text-accent-ink shadow-sm transition-colors hover:bg-accent-hover motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
            >
              <span>View My Orders</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/explore"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-bg-elevated px-5 py-2.5 text-sm font-medium text-fg transition-colors hover:border-accent-border hover:bg-accent-soft motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
            >
              <span>Back to Coffee Book</span>
            </Link>
          </div>
        </GlassCard>
      </section>
    );
  }

  if (cartItems.length === 0) {
    return (
      <section
        aria-labelledby="cart-empty-heading"
        className="mx-auto w-full max-w-2xl"
      >
        <GlassCard
          padding="lg"
          className="reveal-up flex flex-col items-center text-center"
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-full border border-accent-border bg-accent-soft text-accent-text">
            <ShoppingBag className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1
            id="cart-empty-heading"
            className="mt-4 font-serif text-3xl font-semibold tracking-tight text-fg"
          >
            Your cart is empty
          </h1>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-fg-muted sm:text-base">
            Flip through the Coffee Book and tap Add to Cart on any of the{" "}
            {COFFEES.length} drinks to customize your lineup here.
          </p>
          <Link
            href="/explore"
            className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full border border-accent-border bg-accent px-6 py-2.5 text-sm font-medium text-accent-ink shadow-sm transition-colors hover:bg-accent-hover motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          >
            <span>Browse Coffee Book</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </GlassCard>
      </section>
    );
  }

  return (
    <section aria-labelledby="cart-heading" className="reveal-up space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-accent-text">
            Barista Queue
          </p>
          <h1
            id="cart-heading"
            className="mt-1 font-serif text-3xl font-semibold tracking-tight text-fg sm:text-4xl"
          >
            My Cart ({totalCount})
          </h1>
          <p className="mt-1 text-sm text-fg-muted">
            Click any drink card below to customize size, milk, sweetness, or
            add a barista note.
          </p>
        </div>
        <Link
          href="/explore"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border bg-bg-elevated px-4 py-1.5 text-sm font-medium text-fg transition-colors hover:border-accent-border hover:bg-accent-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span>Add More Drinks</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-start">
        {/* Itemized Cart List */}
        <ul className="space-y-4">
          {cartItems.map((item) => {
            const isExpanded = expandedId === item.id;
            const unitPrice = calculateCartItemUnitPrice(item);
            const lineTotal = formatInr(unitPrice * item.quantity);
            const chapterMeta = COFFEE_CHAPTERS.find(
              (c) => c.id === item.category,
            );

            return (
              <li key={item.id}>
                <GlassCard padding="md" className="space-y-4">
                  {/* Clickable top summary */}
                  <div
                    role="button"
                    tabIndex={0}
                    aria-expanded={isExpanded}
                    onClick={() => handleToggleExpand(item)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        handleToggleExpand(item);
                      }
                    }}
                    className="flex cursor-pointer flex-col gap-4 rounded-xl p-1 transition-colors hover:bg-accent-soft/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-4">
                      <CoffeeVisual
                        slug={item.slug}
                        category={item.category}
                        name={item.name}
                        size="sm"
                        className="mx-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-serif text-xl font-semibold text-fg">
                            {item.name}
                          </h2>
                          {chapterMeta?.badge && (
                            <Chip variant="accent" className="text-[10px]">
                              18+
                            </Chip>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-fg-muted sm:text-sm">
                          {item.size} ·{" "}
                          {item.milk === "None"
                            ? "No Milk"
                            : `${item.milk} Milk`}{" "}
                          · {item.sweetness} Sweetness · {item.serveTemperature}
                        </p>
                        {item.baristaNote && (
                          <p className="mt-1 text-xs italic text-accent-text">
                            Note: {item.baristaNote}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                      <span className="font-serif text-lg font-semibold tabular-nums text-fg">
                        {lineTotal}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-accent-text">
                        <SlidersHorizontal
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        <span>{isExpanded ? "Hide options" : "Customize"}</span>
                        {isExpanded ? (
                          <ChevronUp
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        ) : (
                          <ChevronDown
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Stepper + Remove */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                    <div className="liquid-glass inline-flex min-h-10 items-center rounded-full border border-accent-border px-1">
                      <button
                        type="button"
                        onClick={() =>
                          mutateCart(() => decrementCartItem(item.id))
                        }
                        aria-label={`Decrease quantity of ${item.name}`}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-fg transition-colors hover:bg-accent-soft hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <span
                        aria-live="polite"
                        className="min-w-7 px-1 text-center text-sm font-semibold tabular-nums text-fg"
                      >
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          mutateCart(() =>
                            addToCart({
                              slug: item.slug,
                              name: item.name,
                              category: item.category,
                              temperature: item.temperature,
                            }),
                          )
                        }
                        aria-label={`Increase quantity of ${item.name}`}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-fg transition-colors hover:bg-accent-soft hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => mutateCart(() => removeFromCart(item.id))}
                      aria-label={`Remove ${item.name} from cart`}
                      className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-bg-elevated px-3 py-1 text-xs font-medium text-fg-muted transition-colors hover:border-danger-border hover:bg-danger-soft hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>

                  {/* Inline Click-to-Customize Drawer */}
                  {isExpanded && (
                    <div className="space-y-4 rounded-2xl border border-accent-border bg-bg-elevated p-4">
                      <div className="space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-wider text-fg-muted">
                          Size
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {ORDER_SIZES.map((s) => (
                            <Chip
                              key={s.id}
                              variant="outline"
                              selected={item.size === s.id}
                              onClick={() =>
                                mutateCart(() =>
                                  updateCartItemCustomization(item.id, {
                                    size: s.id,
                                  }),
                                )
                              }
                            >
                              {s.label}
                              {s.delta > 0 ? ` (+${formatInr(s.delta)})` : ""}
                            </Chip>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-wider text-fg-muted">
                          Milk
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {CART_MILKS.map((m) => (
                            <Chip
                              key={m}
                              variant="outline"
                              selected={item.milk === m}
                              onClick={() =>
                                mutateCart(() =>
                                  updateCartItemCustomization(item.id, {
                                    milk: m,
                                  }),
                                )
                              }
                            >
                              {m}
                              {m === "Oat" || m === "Almond" || m === "Soy"
                                ? ` (+${formatInr(PLANT_MILK_SURCHARGE_INR)})`
                                : ""}
                            </Chip>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                          <p className="text-xs font-semibold uppercase tracking-wider text-fg-muted">
                            Sweetness
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {ORDER_SWEETNESS.map((sweet) => (
                              <Chip
                                key={sweet}
                                variant="outline"
                                selected={item.sweetness === sweet}
                                onClick={() =>
                                  mutateCart(() =>
                                    updateCartItemCustomization(item.id, {
                                      sweetness: sweet,
                                    }),
                                  )
                                }
                              >
                                {sweet}
                              </Chip>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <p className="text-xs font-semibold uppercase tracking-wider text-fg-muted">
                            Temperature
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {ORDER_TEMPERATURES.map((temp) => (
                              <Chip
                                key={temp}
                                variant="outline"
                                selected={item.serveTemperature === temp}
                                onClick={() =>
                                  mutateCart(() =>
                                    updateCartItemCustomization(item.id, {
                                      serveTemperature: temp,
                                    }),
                                  )
                                }
                              >
                                {temp}
                              </Chip>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor={`cart-note-${item.id}`}
                          className="block text-xs font-semibold uppercase tracking-wider text-fg-muted"
                        >
                          Barista Note
                        </label>
                        <input
                          id={`cart-note-${item.id}`}
                          type="text"
                          value={item.baristaNote}
                          onChange={(e) =>
                            mutateCart(() =>
                              updateCartItemCustomization(item.id, {
                                baristaNote: e.target.value,
                              }),
                            )
                          }
                          placeholder="Extra foam, light ice, cinnamon dust..."
                          className="min-h-10 w-full rounded-xl border border-border bg-bg px-3 text-sm text-fg placeholder:text-fg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        />
                      </div>

                      <div className="flex justify-end">
                        <Button
                          variant="glass"
                          size="xs"
                          onClick={() => setExpandedId(null)}
                        >
                          Done Customizing
                        </Button>
                      </div>
                    </div>
                  )}
                </GlassCard>
              </li>
            );
          })}
        </ul>

        {/* Order Summary */}
        <GlassCard padding="lg" className="space-y-5 lg:sticky lg:top-24">
          <div className="border-b border-border pb-4">
            <p className="text-xs font-medium uppercase tracking-widest text-accent-text">
              Server-Validated Summary
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-fg">
              Order Subtotal
            </h2>
          </div>

          <dl className="space-y-2.5 text-sm">
            {cartItems.map((item) => {
              const unit = calculateCartItemUnitPrice(item);
              return (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3"
                >
                  <dt className="text-fg-muted">
                    {item.quantity} × {item.name}{" "}
                    <span className="text-xs opacity-75">({item.size})</span>
                  </dt>
                  <dd className="shrink-0 font-medium tabular-nums text-fg">
                    {formatInr(unit * item.quantity)}
                  </dd>
                </div>
              );
            })}
          </dl>

          <div className="flex items-baseline justify-between border-t border-border pt-4">
            <span className="text-sm font-medium text-fg-muted">
              Estimated Subtotal ({totalCount} items)
            </span>
            <span className="font-serif text-2xl font-semibold tabular-nums text-fg">
              {formatInr(subtotal)}
            </span>
          </div>

          {authPrompt && (
            <div
              role="alert"
              className="space-y-2.5 rounded-2xl border border-accent-border bg-accent-soft p-3.5 text-xs text-fg"
            >
              <p className="font-medium text-accent-text">
                Sign in to place your order. Your cart items are safely saved in
                your browser.
              </p>
              <Link
                href="/#auth-gateway"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-accent-border bg-accent px-3.5 py-1.5 text-xs font-medium text-accent-ink shadow-sm hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign In on Landing Gateway</span>
              </Link>
            </div>
          )}

          {orderError && (
            <p
              role="alert"
              className="rounded-xl border border-danger-border bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-danger"
            >
              {orderError}
            </p>
          )}

          <Button
            variant="primary"
            size="lg"
            disabled={isPlacing}
            onClick={() => void handlePlaceCartOrder()}
            className="w-full"
          >
            {isPlacing
              ? "Sending to Barista..."
              : "Proceed to Checkout / Place Order"}
          </Button>

          <p className="text-center text-xs text-fg-muted">
            Simulated order only. Final total is verified server-side.
          </p>
        </GlassCard>
      </div>
    </section>
  );
}
