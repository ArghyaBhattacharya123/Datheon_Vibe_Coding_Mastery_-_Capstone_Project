"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Coffee,
  LogIn,
  Receipt,
  Sparkles,
} from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { CoffeeVisual } from "@/components/ui/CoffeeVisual";
import { GlassCard } from "@/components/ui/GlassCard";
import { COFFEES, COFFEE_CHAPTERS, type CoffeeEntry } from "@/data/coffees";
import { useSupabaseUser } from "@/lib/auth";
import {
  ORDER_MILKS,
  ORDER_SIZES,
  ORDER_SWEETNESS,
  ORDER_TEMPERATURES,
  PLANT_MILK_SURCHARGE_INR,
  calculateMockPrice,
  estimatePrepTime,
  fetchSupabaseOrders,
  formatInr,
  getDefaultMilk,
  getDefaultTemperature,
  placeSupabaseOrder,
  type OrderMilk,
  type OrderSize,
  type OrderSweetness,
  type OrderTemperature,
  type SupabaseMockOrder,
} from "@/lib/orders";

export function OrderGateway() {
  const searchParams = useSearchParams();
  const slugParam = searchParams.get("drink");
  const initialCoffee = useMemo(
    () => COFFEES.find((item) => item.slug === slugParam) ?? COFFEES[0],
    [slugParam],
  );

  return (
    <OrderGatewayContent
      key={initialCoffee.slug}
      initialCoffee={initialCoffee}
    />
  );
}

function OrderGatewayContent({
  initialCoffee,
}: {
  initialCoffee: CoffeeEntry;
}) {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const { user } = useSupabaseUser();

  const [selectedSlug, setSelectedSlug] = useState(initialCoffee.slug);
  const [size, setSize] = useState<OrderSize>("Regular");
  const [milk, setMilk] = useState<OrderMilk>(() =>
    getDefaultMilk(initialCoffee),
  );
  const [sweetness, setSweetness] = useState<OrderSweetness>("50%");
  const [temperature, setTemperature] = useState<OrderTemperature>(() =>
    getDefaultTemperature(initialCoffee),
  );
  const [baristaNote, setBaristaNote] = useState("");
  const idempotencyKeyRef = useRef<string | null>(null);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    idempotencyKeyRef.current = crypto.randomUUID();
  }, []);
  const [authPrompt, setAuthPrompt] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] =
    useState<SupabaseMockOrder | null>(null);
  const [recentOrders, setRecentOrders] = useState<SupabaseMockOrder[]>([]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    fetchSupabaseOrders().then(({ data }) => {
      if (active) setRecentOrders(data);
    });
    return () => {
      active = false;
    };
  }, [user]);

  const coffeeMap = useMemo(() => {
    const map = new Map<string, CoffeeEntry>();
    for (const c of COFFEES) {
      map.set(c.slug, c);
    }
    return map;
  }, []);

  const selectedCoffee = useMemo(
    () => coffeeMap.get(selectedSlug) ?? COFFEES[0],
    [coffeeMap, selectedSlug],
  );

  const chapterMeta = useMemo(
    () => COFFEE_CHAPTERS.find((c) => c.id === selectedCoffee.category),
    [selectedCoffee.category],
  );

  const pricing = useMemo(
    () => calculateMockPrice(selectedCoffee.slug, size, milk),
    [selectedCoffee.slug, size, milk],
  );

  function rotateIdempotencyKey() {
    idempotencyKeyRef.current = crypto.randomUUID();
    setOrderError(null);
    setAuthPrompt(false);
  }

  function handleSelectDrink(nextSlug: string) {
    const nextCoffee = coffeeMap.get(nextSlug);
    if (!nextCoffee) return;
    setSelectedSlug(nextCoffee.slug);
    setMilk(getDefaultMilk(nextCoffee));
    setTemperature(getDefaultTemperature(nextCoffee));
    setConfirmedOrder(null);
    rotateIdempotencyKey();
  }

  async function handlePlaceOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (processing) return;

    setProcessing(true);
    setOrderError(null);
    setAuthPrompt(false);

    const activeKey = idempotencyKeyRef.current ?? crypto.randomUUID();
    idempotencyKeyRef.current = activeKey;

    const result = await placeSupabaseOrder(activeKey, [
      {
        slug: selectedCoffee.slug,
        quantity: 1,
        size,
        milk,
        sweetness,
        serveTemperature: temperature,
        baristaNote: baristaNote.trim(),
      },
    ]);

    setProcessing(false);

    if (result.unauthenticated) {
      setAuthPrompt(true);
      return;
    }

    if (result.error || !result.data) {
      setOrderError(
        result.error ?? "Unable to place order right now. Please try again.",
      );
      return;
    }

    setConfirmedOrder(result.data);
    idempotencyKeyRef.current = crypto.randomUUID();
    setRecentOrders((prev) => {
      if (prev.some((o) => o.id === result.data!.id)) return prev;
      return [result.data!, ...prev];
    });
  }

  function handlePlaceAnother() {
    setConfirmedOrder(null);
    setBaristaNote("");
    rotateIdempotencyKey();
  }

  const confirmedLine = confirmedOrder?.items[0];
  const confirmedCoffee = confirmedLine
    ? (coffeeMap.get(confirmedLine.slug) ?? selectedCoffee)
    : selectedCoffee;

  return (
    <div className="flex flex-col gap-10">
      <header className="max-w-2xl">
        <div className="flex flex-wrap items-center gap-2.5">
          <Chip variant="accent">Order Gateway</Chip>
          <Chip variant="outline">Server-Validated · No Payment</Chip>
        </div>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-fg sm:text-5xl">
          Customize your cup
        </h1>
        <p className="mt-3 text-base leading-relaxed text-fg-muted sm:text-lg">
          Pick any drink from the catalog, dial in size, milk, sweetness, and
          temperature, and send an idempotent simulated order to your Tasting
          Room queue.
        </p>
      </header>

      {confirmedOrder && confirmedLine ? (
        <motion.div
          role="status"
          aria-live="polite"
          initial={
            prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }
          }
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.32 }}
        >
          <GlassCard padding="lg" className="mx-auto max-w-3xl">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
              <div className="flex items-start gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-accent-border bg-accent-soft text-accent-text">
                  <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <span className="text-xs font-medium uppercase tracking-widest text-accent-text">
                    Order Placed Confirmation
                  </span>
                  <h2 className="mt-1 font-serif text-2xl font-semibold text-fg sm:text-3xl">
                    Order {confirmedOrder.order_code}
                  </h2>
                  <p className="mt-1 text-sm text-fg-muted">
                    Verified and priced by Supabase · Status:{" "}
                    <span className="font-medium capitalize text-fg">
                      {confirmedOrder.status}
                    </span>
                  </p>
                </div>
              </div>

              <div className="inline-flex items-center gap-1.5 rounded-full border border-accent-border bg-accent-soft px-3.5 py-1.5 text-xs font-semibold text-accent-text">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  Est. prep: {estimatePrepTime(confirmedCoffee.category)}
                </span>
              </div>
            </div>

            <div className="mt-4 flex justify-center">
              <CoffeeVisual
                slug={confirmedLine.slug}
                category={confirmedCoffee.category}
                name={confirmedCoffee.name}
                size="sm"
              />
            </div>

            <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="editorial-card rounded-2xl p-4">
                <dt className="text-xs font-medium uppercase tracking-wider text-fg-muted">
                  Drink
                </dt>
                <dd className="mt-1 font-serif text-xl font-semibold text-fg">
                  {confirmedCoffee.name}
                </dd>
                <dd className="mt-1 text-xs text-fg-muted">
                  {confirmedLine.size} · {confirmedLine.temperature} · Milk:{" "}
                  {confirmedLine.milk} · Sweetness: {confirmedLine.sweetness}
                </dd>
              </div>

              <div className="editorial-card rounded-2xl p-4">
                <dt className="text-xs font-medium uppercase tracking-wider text-fg-muted">
                  Server-Verified Total
                </dt>
                <dd className="mt-1 font-serif text-xl font-semibold tabular-nums text-fg">
                  {formatInr(confirmedOrder.total_amount)}
                </dd>
                <dd className="mt-1 text-xs text-fg-muted">
                  {confirmedLine.baristaNote
                    ? `Barista note: "${confirmedLine.baristaNote}"`
                    : "No special barista note"}
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/orders"
                className={buttonClasses({
                  variant: "primary",
                  size: "md",
                })}
              >
                <span>View My Orders</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>

              <Button
                type="button"
                variant="glass"
                size="md"
                onClick={handlePlaceAnother}
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Place Another Order</span>
              </Button>

              <Link
                href="/explore"
                className={buttonClasses({
                  variant: "ghost",
                  size: "md",
                  className: "border border-border bg-bg",
                })}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back to Coffee Book</span>
              </Link>
            </div>
          </GlassCard>
        </motion.div>
      ) : (
        <form
          onSubmit={handlePlaceOrder}
          className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
        >
          {/* Left: drink selector + customization chips */}
          <div className="editorial-card flex flex-col gap-6 rounded-3xl p-5 sm:p-7 lg:col-span-7">
            <div>
              <label
                htmlFor="order-drink-select"
                className="block text-sm font-semibold text-fg"
              >
                Selected Drink
              </label>
              <select
                id="order-drink-select"
                value={selectedCoffee.slug}
                onChange={(event) => handleSelectDrink(event.target.value)}
                className="mt-2 min-h-11 w-full rounded-xl border border-border bg-bg px-3.5 py-2 text-sm font-medium text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
              >
                {COFFEE_CHAPTERS.map((group) => (
                  <optgroup key={group.id} label={group.label}>
                    {COFFEES.filter((c) => c.category === group.id).map(
                      (drink) => (
                        <option key={drink.slug} value={drink.slug}>
                          {drink.name}
                        </option>
                      ),
                    )}
                  </optgroup>
                ))}
              </select>
              <p className="mt-2 text-xs leading-relaxed text-fg-muted sm:text-sm">
                {selectedCoffee.description}
              </p>
            </div>

            <fieldset>
              <legend className="text-sm font-semibold text-fg">Size</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {ORDER_SIZES.map((option) => (
                  <Chip
                    key={option.id}
                    variant="outline"
                    selected={size === option.id}
                    onClick={() => {
                      setSize(option.id);
                      rotateIdempotencyKey();
                    }}
                  >
                    {option.label}
                    {option.delta > 0 ? ` (+${formatInr(option.delta)})` : ""}
                  </Chip>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="text-sm font-semibold text-fg">Milk</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {ORDER_MILKS.map((option) => (
                  <Chip
                    key={option}
                    variant="outline"
                    selected={milk === option}
                    onClick={() => {
                      setMilk(option);
                      rotateIdempotencyKey();
                    }}
                  >
                    {option}
                    {option === "Oat" || option === "Almond" || option === "Soy"
                      ? ` (+${formatInr(PLANT_MILK_SURCHARGE_INR)})`
                      : ""}
                  </Chip>
                ))}
              </div>
            </fieldset>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <fieldset>
                <legend className="text-sm font-semibold text-fg">
                  Sweetness
                </legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ORDER_SWEETNESS.map((option) => (
                    <Chip
                      key={option}
                      variant="outline"
                      selected={sweetness === option}
                      onClick={() => {
                        setSweetness(option);
                        rotateIdempotencyKey();
                      }}
                    >
                      {option}
                    </Chip>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className="text-sm font-semibold text-fg">
                  Temperature
                </legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ORDER_TEMPERATURES.map((option) => (
                    <Chip
                      key={option}
                      variant="outline"
                      selected={temperature === option}
                      onClick={() => {
                        setTemperature(option);
                        rotateIdempotencyKey();
                      }}
                    >
                      {option}
                    </Chip>
                  ))}
                </div>
              </fieldset>
            </div>

            <div>
              <label
                htmlFor="order-barista-note"
                className="block text-sm font-semibold text-fg"
              >
                Barista Note{" "}
                <span className="font-normal text-fg-muted">(optional)</span>
              </label>
              <textarea
                id="order-barista-note"
                rows={2}
                maxLength={160}
                value={baristaNote}
                onChange={(event) => {
                  setBaristaNote(event.target.value);
                  rotateIdempotencyKey();
                }}
                placeholder="Extra hot, light ice, or cocoa dust on top..."
                className="mt-2 w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-fg placeholder:text-fg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
              />
            </div>
          </div>

          {/* Right: Order Summary Card */}
          <GlassCard
            as="aside"
            padding="lg"
            aria-label="Mock order summary"
            className="flex flex-col gap-5 lg:col-span-5"
          >
            <div className="flex items-start justify-between gap-2 border-b border-border pb-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-accent-text">
                  <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Order Summary</span>
                </div>
                <h2 className="mt-1 font-serif text-2xl font-semibold text-fg">
                  {selectedCoffee.name}
                </h2>
              </div>
              <Chip
                variant={
                  selectedCoffee.category === "alcoholic" ? "accent" : "outline"
                }
              >
                {chapterMeta?.badge ?? chapterMeta?.label}
              </Chip>
            </div>

            <div className="py-1">
              <CoffeeVisual
                slug={selectedCoffee.slug}
                category={selectedCoffee.category}
                name={selectedCoffee.name}
                size="md"
              />
            </div>

            <ul className="flex flex-col gap-1.5 text-sm text-fg-muted">
              <li>
                <strong className="font-medium text-fg">Format:</strong> {size}{" "}
                · {temperature}
              </li>
              <li>
                <strong className="font-medium text-fg">Milk:</strong> {milk}
              </li>
              <li>
                <strong className="font-medium text-fg">Sweetness:</strong>{" "}
                {sweetness}
              </li>
              <li>
                <strong className="font-medium text-fg">Allergens:</strong>{" "}
                {selectedCoffee.allergens.length > 0
                  ? selectedCoffee.allergens.join(", ")
                  : "None listed"}
              </li>
            </ul>

            <dl className="flex flex-col gap-2 border-t border-border pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-fg-muted">Base drink</dt>
                <dd className="font-medium tabular-nums text-fg">
                  {formatInr(pricing.base)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-fg-muted">Size ({size})</dt>
                <dd className="font-medium tabular-nums text-fg">
                  {formatInr(pricing.sizeAdd)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-fg-muted">Milk ({milk})</dt>
                <dd className="font-medium tabular-nums text-fg">
                  {formatInr(pricing.milkAdd)}
                </dd>
              </div>
              <div className="mt-1 flex justify-between border-t border-border pt-2.5 text-base font-semibold text-fg">
                <dt>Estimated total</dt>
                <dd className="tabular-nums">{formatInr(pricing.total)}</dd>
              </div>
            </dl>

            {authPrompt && (
              <div
                role="alert"
                className="space-y-2.5 rounded-2xl border border-accent-border bg-accent-soft p-3.5 text-xs text-fg"
              >
                <p className="font-medium text-accent-text">
                  Sign in required to place orders. Your customizations remain
                  ready here.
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

            <div className="flex flex-col gap-2.5 pt-1">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={processing}
                className="w-full"
              >
                <Coffee className="h-4 w-4" aria-hidden="true" />
                <span>
                  {processing ? "Placing mock order..." : "Place Mock Order"}
                </span>
              </Button>

              <Link
                href="/explore"
                className={buttonClasses({
                  variant: "ghost",
                  size: "sm",
                  className: "w-full border border-border bg-bg",
                })}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back to Coffee Book</span>
              </Link>
            </div>
          </GlassCard>
        </form>
      )}

      {user && recentOrders.length > 0 && (
        <section
          aria-labelledby="recent-orders-heading"
          className="border-t border-border pt-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2
                id="recent-orders-heading"
                className="font-serif text-2xl font-semibold text-fg"
              >
                Recent Orders ({recentOrders.length})
              </h2>
              <p className="mt-1 text-sm text-fg-muted">
                Server-verified orders synced to your Tasting Room account.
              </p>
            </div>
            <Link
              href="/orders"
              className="text-sm font-medium text-accent-text underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              View all in My Orders →
            </Link>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {recentOrders.slice(0, 6).map((item) => {
              const firstLine = item.items[0];
              const drinkLabel = firstLine
                ? (coffeeMap.get(firstLine.slug)?.name ?? firstLine.slug)
                : "Coffee Order";
              const extraCount = item.items.length - 1;

              return (
                <div
                  key={item.id}
                  className="editorial-card rounded-2xl p-4 text-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-accent-text">
                      {item.order_code}
                    </span>
                    <span className="text-xs font-medium tabular-nums text-fg-muted">
                      {formatInr(item.total_amount)}
                    </span>
                  </div>
                  <p className="mt-1 font-serif text-lg font-semibold text-fg">
                    {drinkLabel}
                    {extraCount > 0 ? ` + ${extraCount} more` : ""}
                  </p>
                  {firstLine && (
                    <p className="mt-1 text-xs text-fg-muted">
                      {firstLine.size} · {firstLine.temperature} ·{" "}
                      {firstLine.milk} milk · {firstLine.sweetness} sweet
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
