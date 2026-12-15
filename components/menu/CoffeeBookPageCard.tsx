"use client";

import { useRef } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Minus, Plus, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { CoffeeVisual } from "@/components/ui/CoffeeVisual";
import { COFFEE_CHAPTERS, type CoffeeEntry } from "@/data/coffees";
import { addToCart, decrementCartItem, useCart } from "@/lib/cart";

interface CoffeeBookPageCardProps {
  coffee: CoffeeEntry;
  pageNumber: number;
  isFlipped: boolean;
  onToggleFlip: (slug: string) => void;
}

const CAFFEINE_LABELS: Record<CoffeeEntry["caffeine"], string> = {
  none: "Caffeine-free",
  low: "Low caffeine",
  medium: "Medium caffeine",
  high: "High caffeine",
};

const BODY_LABELS: Record<CoffeeEntry["body"], string> = {
  light: "Light body",
  medium: "Medium body",
  full: "Full body",
};

export function CoffeeBookPageCard({
  coffee,
  pageNumber,
  isFlipped,
  onToggleFlip,
}: CoffeeBookPageCardProps) {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const frontFlipRef = useRef<HTMLButtonElement>(null);
  const backFlipRef = useRef<HTMLButtonElement>(null);
  const cartItems = useCart();
  const cartQty =
    cartItems.find((item) => item.slug === coffee.slug)?.quantity ?? 0;

  const chapterMeta = COFFEE_CHAPTERS.find((c) => c.id === coffee.category);
  const formattedPage = String(pageNumber).padStart(2, "0");
  const orderHref = `/order?drink=${encodeURIComponent(coffee.slug)}`;

  function handleFlip(target: "details" | "overview") {
    onToggleFlip(coffee.slug);
    requestAnimationFrame(() => {
      if (target === "details") {
        backFlipRef.current?.focus();
      } else {
        frontFlipRef.current?.focus();
      }
    });
  }

  function handleIncrement(e: React.MouseEvent<HTMLButtonElement>) {
    e.stopPropagation();
    addToCart({
      slug: coffee.slug,
      name: coffee.name,
      category: coffee.category,
      temperature: coffee.temperature,
      milkLabel: coffee.milk,
    });
  }

  function handleDecrement(e: React.MouseEvent<HTMLButtonElement>) {
    e.stopPropagation();
    decrementCartItem(coffee.slug);
  }

  function renderActionBar(compact = false) {
    return (
      <div className="flex items-center justify-between gap-1.5 sm:gap-2">
        {cartQty === 0 ? (
          <Button
            type="button"
            variant="glass"
            size="xs"
            onClick={handleIncrement}
            aria-label={`Add ${coffee.name} to cart`}
            className={`whitespace-nowrap ${compact ? "min-h-9" : ""}`}
          >
            <ShoppingBag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Add to Cart</span>
          </Button>
        ) : (
          <div
            onClick={(e) => e.stopPropagation()}
            className={`liquid-glass inline-flex items-center rounded-full border border-accent-border px-1 ${
              compact ? "min-h-9" : "min-h-10"
            }`}
          >
            <button
              type="button"
              onClick={handleDecrement}
              aria-label={`Decrease quantity of ${coffee.name}`}
              className={`inline-flex cursor-pointer items-center justify-center rounded-full text-fg transition-colors hover:bg-accent-soft hover:text-accent-text motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                compact ? "h-7 w-7" : "h-8 w-8"
              }`}
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span
              aria-live="polite"
              aria-label={`${cartQty} ${coffee.name} in cart`}
              className="min-w-6 px-1 text-center text-xs font-semibold tabular-nums text-fg sm:text-sm"
            >
              {cartQty}
            </span>
            <button
              type="button"
              onClick={handleIncrement}
              aria-label={`Increase quantity of ${coffee.name}`}
              className={`inline-flex cursor-pointer items-center justify-center rounded-full text-fg transition-colors hover:bg-accent-soft hover:text-accent-text motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                compact ? "h-7 w-7" : "h-8 w-8"
              }`}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        <Link
          href={orderHref}
          onClick={(e) => e.stopPropagation()}
          className={
            compact
              ? "inline-flex min-h-9 items-center gap-1 whitespace-nowrap rounded-full border border-accent-border bg-accent px-2.5 py-1 text-xs font-medium text-accent-ink shadow-sm transition-colors hover:bg-accent-hover motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg sm:gap-1.5 sm:px-3.5"
              : "inline-flex min-h-10 items-center gap-1 whitespace-nowrap rounded-full border border-accent-border bg-accent px-3 py-1.5 text-xs font-medium text-accent-ink shadow-sm transition-colors hover:bg-accent-hover motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg sm:gap-1.5 sm:px-4 sm:text-sm"
          }
        >
          <span>Order This Drink</span>
          <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  const frontContent = (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-widest text-accent-text">
          Page {formattedPage}
        </span>
        <Chip variant={coffee.category === "alcoholic" ? "accent" : "outline"}>
          {chapterMeta?.badge ?? chapterMeta?.label}
        </Chip>
      </div>

      <div className="mt-3 shrink-0">
        <p className="text-[11px] font-medium uppercase tracking-wider text-fg-muted">
          {coffee.subCategory}
        </p>
        <h3 className="mt-1 font-serif text-xl font-semibold leading-snug tracking-tight text-fg sm:text-[1.55rem]">
          {coffee.name}
        </h3>
      </div>

      <button
        ref={frontFlipRef}
        type="button"
        onClick={() => handleFlip("details")}
        aria-expanded={isFlipped}
        aria-label={`Flip card to view details for ${coffee.name}`}
        className="group my-1 flex w-full flex-1 cursor-pointer items-center justify-center rounded-2xl py-2 transition-transform duration-200 hover:scale-[1.02] motion-reduce:transition-none motion-reduce:hover:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
      >
        <CoffeeVisual
          slug={coffee.slug}
          category={coffee.category}
          name={coffee.name}
          size="book"
        />
      </button>

      <p className="mb-4 shrink-0 text-sm leading-relaxed text-fg-muted sm:text-[15px]">
        {coffee.description}
      </p>

      <div className="mt-auto shrink-0 border-t border-border pt-3.5">
        <p className="mb-3 text-xs font-medium text-fg-muted">
          {coffee.flavorNotes.slice(0, 2).join(" · ")} ·{" "}
          {coffee.temperature === "hot" ? "Served Hot" : "Served Cold"} ·{" "}
          {BODY_LABELS[coffee.body]}
        </p>

        {renderActionBar(false)}
      </div>
    </div>
  );

  const isWarningDietary =
    coffee.dietaryNotes.includes("Allergens") ||
    coffee.dietaryNotes.includes("18+");

  const backContent = (
    <div
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("a, button")) return;
        handleFlip("overview");
      }}
      className="flex h-full cursor-pointer flex-col gap-2"
    >
      <button
        ref={backFlipRef}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleFlip("overview");
        }}
        aria-expanded={isFlipped}
        aria-label={`Flip card back to overview for ${coffee.name}`}
        className="w-full shrink-0 cursor-pointer rounded-lg border-b border-border pb-2 text-left transition-colors hover:border-accent-border motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
      >
        <span className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-medium uppercase tracking-widest text-accent-text">
            {coffee.subCategory}
          </span>
          <span className="shrink-0 text-[10px] font-medium text-fg-muted">
            Tap header to flip back
          </span>
        </span>
        <span className="mt-0.5 block font-serif text-lg font-semibold leading-tight text-fg sm:text-xl">
          {coffee.name}
        </span>
      </button>

      <p className="shrink-0 text-xs leading-relaxed text-fg-muted">
        {coffee.detailedDescription}
      </p>

      <dl className="grid shrink-0 grid-cols-2 gap-1.5 text-[11px] leading-snug">
        <div className="rounded-lg border border-border bg-bg-elevated px-2.5 py-1.5">
          <dt className="text-[10px] font-semibold uppercase tracking-wider text-fg-muted">
            Ratio
          </dt>
          <dd className="mt-0.5 line-clamp-2 text-fg">{coffee.ratio}</dd>
        </div>
        <div className="rounded-lg border border-border bg-bg-elevated px-2.5 py-1.5">
          <dt className="text-[10px] font-semibold uppercase tracking-wider text-fg-muted">
            Roast
          </dt>
          <dd className="mt-0.5 line-clamp-2 text-fg">{coffee.roast}</dd>
        </div>
        <div className="rounded-lg border border-border bg-bg-elevated px-2.5 py-1.5">
          <dt className="text-[10px] font-semibold uppercase tracking-wider text-fg-muted">
            Caffeine
          </dt>
          <dd className="mt-0.5 text-fg">
            {CAFFEINE_LABELS[coffee.caffeine]} · {coffee.bitterness}/5 bitter
          </dd>
        </div>
        <div className="rounded-lg border border-border bg-bg-elevated px-2.5 py-1.5">
          <dt className="text-[10px] font-semibold uppercase tracking-wider text-fg-muted">
            Origin
          </dt>
          <dd className="mt-0.5 line-clamp-2 text-fg">{coffee.origin}</dd>
        </div>
      </dl>

      <div className="shrink-0 space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-fg-muted">
            Ingredients
          </span>
          <span
            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
              isWarningDietary
                ? "border-accent-border bg-accent-soft text-accent-text"
                : "border-border bg-bg-elevated text-fg"
            }`}
          >
            {coffee.dietaryNotes}
          </span>
        </div>
        <ul className="flex flex-wrap gap-1" aria-label="Ingredients">
          {coffee.ingredients.map((item) => (
            <li
              key={item}
              className="rounded-md border border-border bg-bg-elevated px-1.5 py-0.5 text-[11px] leading-tight text-fg"
            >
              {item}
            </li>
          ))}
        </ul>
      </div>

      <div className="shrink-0 space-y-1">
        <span className="block text-[10px] font-semibold uppercase tracking-wider text-fg-muted">
          Customizable
        </span>
        <p className="text-[11px] leading-snug text-fg-muted">
          {coffee.customizable.join(" · ")}
        </p>
      </div>

      <div className="mt-auto shrink-0 border-t border-border pt-2.5">
        {renderActionBar(true)}
      </div>
    </div>
  );

  if (prefersReducedMotion) {
    return (
      <article className="relative h-[576px] w-full sm:h-[540px]">
        <motion.div
          key={isFlipped ? "back" : "front"}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.16 }}
          style={{ backdropFilter: "none" }}
          className={`h-full w-full overflow-y-auto rounded-2xl p-5 sm:p-6 ${
            isFlipped ? "book-page-back" : "book-page-front"
          }`}
        >
          {isFlipped ? backContent : frontContent}
        </motion.div>
      </article>
    );
  }

  return (
    <article className="book-perspective relative h-[576px] w-full sm:h-[540px]">
      <motion.div
        className="book-3d relative h-full w-full"
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
      >
        <div
          aria-hidden={isFlipped}
          inert={isFlipped}
          style={{ backdropFilter: "none" }}
          className="book-page-front backface-hidden absolute inset-0 overflow-y-auto rounded-2xl p-5 sm:p-6"
        >
          {frontContent}
        </div>

        <div
          aria-hidden={!isFlipped}
          inert={!isFlipped}
          style={{ transform: "rotateY(180deg)", backdropFilter: "none" }}
          className="book-page-back backface-hidden absolute inset-0 overflow-y-auto rounded-2xl p-5 sm:p-6"
        >
          {backContent}
        </div>
      </motion.div>
    </article>
  );
}
