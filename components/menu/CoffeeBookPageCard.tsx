"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { CoffeeVisual } from "@/components/ui/CoffeeVisual";
import { COFFEE_CHAPTERS, type CoffeeEntry } from "@/data/coffees";
import { addToCart } from "@/lib/cart";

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
  const addedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [justAdded, setJustAdded] = useState(false);

  const chapterMeta = COFFEE_CHAPTERS.find((c) => c.id === coffee.category);
  const formattedPage = String(pageNumber).padStart(2, "0");
  const orderHref = `/order?drink=${encodeURIComponent(coffee.slug)}`;

  useEffect(() => {
    return () => {
      if (addedTimerRef.current) {
        clearTimeout(addedTimerRef.current);
      }
    };
  }, []);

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

  function handleAddToCart(e: React.MouseEvent<HTMLButtonElement>) {
    e.stopPropagation();
    addToCart({
      slug: coffee.slug,
      name: coffee.name,
      category: coffee.category,
      temperature: coffee.temperature,
    });
    setJustAdded(true);
    if (addedTimerRef.current) {
      clearTimeout(addedTimerRef.current);
    }
    addedTimerRef.current = setTimeout(() => {
      setJustAdded(false);
    }, 1200);
  }

  function renderActionBar(compact = false) {
    return (
      <div className="flex items-center justify-between gap-1.5 sm:gap-2">
        <Button
          type="button"
          variant="glass"
          size="xs"
          onClick={handleAddToCart}
          aria-live="polite"
          aria-label={
            justAdded
              ? `${coffee.name} added to cart`
              : `Add ${coffee.name} to cart`
          }
          className={`whitespace-nowrap ${
            compact ? "min-h-9" : ""
          } ${
            justAdded
              ? "border-accent-border bg-accent-soft text-accent-text"
              : ""
          }`}
        >
          {justAdded ? (
            <span>Added ✓</span>
          ) : (
            <>
              <ShoppingBag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Add to Cart</span>
            </>
          )}
        </Button>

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

  const tastingOverview = coffee.detailedDescription ?? coffee.description;
  const ingredientsList =
    coffee.ingredients ??
    (coffee.milk !== "None"
      ? ["Coffee beans", "Filtered water", coffee.milk]
      : ["Coffee beans", "Filtered water"]);
  const dietaryBadge =
    coffee.dietaryNotes ??
    (coffee.category === "alcoholic"
      ? coffee.allergens.length > 0
        ? `Alcohol · 18+ · Allergens: ${coffee.allergens.join(", ")}`
        : "Alcohol · 18+"
      : coffee.allergens.length > 0
        ? `Allergens: ${coffee.allergens.join(", ")}`
        : "100% Dairy-Free & Vegan");
  const customizableList = coffee.customizable ?? [
    "Roast or shot count",
    "Milk or plant-based option",
    "Sweetness level",
  ];
  const isWarningDietary =
    dietaryBadge.includes("Allergens") || dietaryBadge.includes("18+");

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
        {tastingOverview}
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
            {dietaryBadge}
          </span>
        </div>
        <ul className="flex flex-wrap gap-1" aria-label="Ingredients">
          {ingredientsList.map((item) => (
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
          {customizableList.join(" · ")}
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
