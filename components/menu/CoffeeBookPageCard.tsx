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

  const backContent = (
    <div
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("a, button")) return;
        handleFlip("overview");
      }}
      className="flex h-full cursor-pointer flex-col justify-between gap-3"
    >
      <div className="min-w-0">
        <button
          ref={backFlipRef}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleFlip("overview");
          }}
          aria-expanded={isFlipped}
          aria-label={`Flip card back to overview for ${coffee.name}`}
          className="flex w-full cursor-pointer items-start justify-between gap-2 rounded-lg border-b border-border pb-2.5 text-left transition-colors hover:border-accent-border motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
        >
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] font-medium uppercase tracking-widest text-accent-text">
              {coffee.subCategory}
            </span>
            <span className="mt-0.5 block font-serif text-xl font-semibold text-fg">
              {coffee.name}
            </span>
          </span>
        </button>

        <div className="mt-2.5 flex flex-wrap gap-1.5" aria-label="Flavor notes">
          {coffee.flavorNotes.map((note) => (
            <Chip key={note} variant="accent" className="px-2.5 py-0.5 text-xs">
              {note}
            </Chip>
          ))}
        </div>

        <dl className="mt-3 grid grid-cols-1 gap-1.5 text-xs sm:text-[13px]">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <dt className="font-semibold uppercase tracking-wider text-fg-muted">
                Temp &amp; Body
              </dt>
              <dd className="text-fg">
                {coffee.temperature === "hot" ? "Hot" : "Cold"} ·{" "}
                {BODY_LABELS[coffee.body]}
              </dd>
            </div>
            <div>
              <dt className="font-semibold uppercase tracking-wider text-fg-muted">
                Milk
              </dt>
              <dd className="text-fg">{coffee.milk}</dd>
            </div>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="font-semibold uppercase tracking-wider text-fg-muted">
              Roast
            </dt>
            <dd className="text-fg">{coffee.roast}</dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="font-semibold uppercase tracking-wider text-fg-muted">
              Ratio
            </dt>
            <dd className="text-fg">{coffee.ratio}</dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="font-semibold uppercase tracking-wider text-fg-muted">
              Origin
            </dt>
            <dd className="text-fg">{coffee.origin}</dd>
          </div>
        </dl>
      </div>

      <div className="flex flex-col gap-2.5 border-t border-border pt-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium text-fg">
            {CAFFEINE_LABELS[coffee.caffeine]}
          </span>

          <div className="flex items-center gap-1.5">
            <span className="text-fg-muted">Bitterness:</span>
            <span
              className="inline-flex items-center gap-1"
              aria-label={`Bitterness ${coffee.bitterness} out of 5`}
            >
              {[1, 2, 3, 4, 5].map((level) => (
                <span
                  key={level}
                  aria-hidden="true"
                  className={
                    level <= coffee.bitterness
                      ? "h-2 w-2 rounded-full bg-accent"
                      : "h-2 w-2 rounded-full border border-border"
                  }
                />
              ))}
            </span>
          </div>
        </div>

        <span className="text-fg-muted">
          Allergens:{" "}
          <strong
            className={
              coffee.allergens.length > 0
                ? "font-semibold text-accent-text"
                : "font-medium text-fg"
            }
          >
            {coffee.allergens.length > 0 ? coffee.allergens.join(", ") : "None"}
          </strong>
        </span>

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
          className="book-page-front backface-hidden absolute inset-0 overflow-y-auto rounded-2xl p-5 sm:p-6"
        >
          {frontContent}
        </div>

        <div
          aria-hidden={!isFlipped}
          inert={!isFlipped}
          style={{ transform: "rotateY(180deg)" }}
          className="book-page-back backface-hidden absolute inset-0 overflow-y-auto rounded-2xl p-5 sm:p-6"
        >
          {backContent}
        </div>
      </motion.div>
    </article>
  );
}
