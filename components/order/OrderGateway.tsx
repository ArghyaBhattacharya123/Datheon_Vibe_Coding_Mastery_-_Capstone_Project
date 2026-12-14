"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Coffee,
  Receipt,
  Sparkles,
} from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { CoffeeVisual } from "@/components/ui/CoffeeVisual";
import { GlassCard } from "@/components/ui/GlassCard";
import { COFFEES, COFFEE_CHAPTERS, type CoffeeEntry } from "@/data/coffees";
import {
  ORDER_MILKS,
  ORDER_SIZES,
  ORDER_SWEETNESS,
  ORDER_TEMPERATURES,
  calculateMockPrice,
  estimatePrepTime,
  generateOrderId,
  getDefaultMilk,
  getDefaultTemperature,
  saveMockOrder,
  useMockOrders,
  type MockOrder,
  type OrderMilk,
  type OrderSize,
  type OrderSweetness,
  type OrderTemperature,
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
  const recentOrders = useMockOrders();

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
  const [processing, setProcessing] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<MockOrder | null>(null);

  const selectedCoffee = useMemo(
    () => COFFEES.find((item) => item.slug === selectedSlug) ?? COFFEES[0],
    [selectedSlug],
  );

  const chapterMeta = useMemo(
    () => COFFEE_CHAPTERS.find((c) => c.id === selectedCoffee.category),
    [selectedCoffee.category],
  );

  const pricing = useMemo(
    () => calculateMockPrice(selectedCoffee.category, size, milk),
    [selectedCoffee.category, size, milk],
  );

  function handleSelectDrink(nextSlug: string) {
    const nextCoffee = COFFEES.find((item) => item.slug === nextSlug);
    if (!nextCoffee) return;
    setSelectedSlug(nextCoffee.slug);
    setMilk(getDefaultMilk(nextCoffee));
    setTemperature(getDefaultTemperature(nextCoffee));
    setConfirmedOrder(null);
  }

  async function handlePlaceOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (processing) return;

    setProcessing(true);
    await new Promise((resolve) => setTimeout(resolve, 600));

    const order: MockOrder = {
      orderId: generateOrderId(),
      drinkSlug: selectedCoffee.slug,
      drinkName: selectedCoffee.name,
      category: selectedCoffee.category,
      size,
      milk,
      sweetness,
      temperature,
      baristaNote: baristaNote.trim(),
      totalPrice: pricing.total,
      prepTime: estimatePrepTime(selectedCoffee.category),
      createdAt: new Date().toISOString(),
    };

    saveMockOrder(order);
    setConfirmedOrder(order);
    setProcessing(false);
  }

  function handlePlaceAnother() {
    setConfirmedOrder(null);
    setBaristaNote("");
  }

  return (
    <div className="flex flex-col gap-10">
      <header className="max-w-2xl">
        <div className="flex flex-wrap items-center gap-2.5">
          <Chip variant="accent">Mock Order Gateway</Chip>
          <Chip variant="outline">Local Preview · No Payment</Chip>
        </div>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-fg sm:text-5xl">
          Customize your cup
        </h1>
        <p className="mt-3 text-base leading-relaxed text-fg-muted sm:text-lg">
          Pick any drink from the catalog, dial in size, milk, sweetness, and
          temperature, and preview how orders flow into your local session.
        </p>
      </header>

      {confirmedOrder ? (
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
                    Order {confirmedOrder.orderId}
                  </h2>
                  <p className="mt-1 text-sm text-fg-muted">
                    Saved locally in{" "}
                    <code className="rounded bg-accent-soft px-1.5 py-0.5 text-xs text-accent-text">
                      brewpath_mock_orders
                    </code>{" "}
                    for backend sync in later tasks.
                  </p>
                </div>
              </div>

              <div className="inline-flex items-center gap-1.5 rounded-full border border-accent-border bg-accent-soft px-3.5 py-1.5 text-xs font-semibold text-accent-text">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Est. prep: {confirmedOrder.prepTime}</span>
              </div>
            </div>

            <div className="mt-4 flex justify-center">
              <CoffeeVisual
                slug={confirmedOrder.drinkSlug}
                category={confirmedOrder.category}
                name={confirmedOrder.drinkName}
                size="sm"
              />
            </div>

            <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="editorial-card rounded-2xl p-4">
                <dt className="text-xs font-medium uppercase tracking-wider text-fg-muted">
                  Drink
                </dt>
                <dd className="mt-1 font-serif text-xl font-semibold text-fg">
                  {confirmedOrder.drinkName}
                </dd>
                <dd className="mt-1 text-xs text-fg-muted">
                  {confirmedOrder.size} · {confirmedOrder.temperature} · Milk:{" "}
                  {confirmedOrder.milk} · Sweetness: {confirmedOrder.sweetness}
                </dd>
              </div>

              <div className="editorial-card rounded-2xl p-4">
                <dt className="text-xs font-medium uppercase tracking-wider text-fg-muted">
                  Simulated Total
                </dt>
                <dd className="mt-1 font-serif text-xl font-semibold text-fg">
                  ${confirmedOrder.totalPrice.toFixed(2)}
                </dd>
                <dd className="mt-1 text-xs text-fg-muted">
                  {confirmedOrder.baristaNote
                    ? `Barista note: "${confirmedOrder.baristaNote}"`
                    : "No special barista note"}
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={handlePlaceAnother}
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Place Another Order</span>
              </Button>

              <Link
                href="/explore"
                className={buttonClasses({
                  variant: "glass",
                  size: "md",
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
                    onClick={() => setSize(option.id)}
                  >
                    {option.label}
                    {option.delta > 0 ? ` (+$${option.delta.toFixed(2)})` : ""}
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
                    onClick={() => setMilk(option)}
                  >
                    {option}
                    {option === "Oat" || option === "Almond" ? " (+$0.65)" : ""}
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
                      onClick={() => setSweetness(option)}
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
                      onClick={() => setTemperature(option)}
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
                onChange={(event) => setBaristaNote(event.target.value)}
                placeholder="Extra hot, light ice, or cocoa dust on top..."
                className="mt-2 w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-fg placeholder:text-fg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
              />
            </div>
          </div>

          {/* Right: Mock Order Summary Card */}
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
                  <span>Mock Summary</span>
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
                <dt className="text-fg-muted">Base drink (simulated)</dt>
                <dd className="font-medium text-fg">
                  ${pricing.base.toFixed(2)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-fg-muted">Size ({size})</dt>
                <dd className="font-medium text-fg">
                  ${pricing.sizeAdd.toFixed(2)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-fg-muted">Milk ({milk})</dt>
                <dd className="font-medium text-fg">
                  ${pricing.milkAdd.toFixed(2)}
                </dd>
              </div>
              <div className="mt-1 flex justify-between border-t border-border pt-2.5 text-base font-semibold text-fg">
                <dt>Estimated total</dt>
                <dd>${pricing.total.toFixed(2)}</dd>
              </div>
            </dl>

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

      {recentOrders.length > 0 && (
        <section
          aria-labelledby="recent-orders-heading"
          className="border-t border-border pt-8"
        >
          <h2
            id="recent-orders-heading"
            className="font-serif text-2xl font-semibold text-fg"
          >
            Saved Mock Orders ({recentOrders.length})
          </h2>
          <p className="mt-1 text-sm text-fg-muted">
            Stored locally in{" "}
            <code className="rounded bg-accent-soft px-1.5 py-0.5 text-xs text-accent-text">
              brewpath_mock_orders
            </code>{" "}
            for later backend synchronization.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {recentOrders.slice(0, 6).map((item) => (
              <div
                key={item.orderId}
                className="editorial-card rounded-2xl p-4 text-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-accent-text">
                    {item.orderId}
                  </span>
                  <span className="text-xs text-fg-muted">
                    ${item.totalPrice.toFixed(2)}
                  </span>
                </div>
                <p className="mt-1 font-serif text-lg font-semibold text-fg">
                  {item.drinkName}
                </p>
                <p className="mt-1 text-xs text-fg-muted">
                  {item.size} · {item.temperature} · {item.milk} milk ·{" "}
                  {item.sweetness} sweet
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
