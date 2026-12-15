"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { CoffeeBookPageCard } from "@/components/menu/CoffeeBookPageCard";
import {
  COFFEES,
  COFFEE_CHAPTERS,
  type CoffeeCategory,
  type CoffeeEntry,
} from "@/data/coffees";
import {
  getCoffeeSearchQuery,
  setCoffeeSearchQuery,
  subscribeCoffeeSearchCommit,
  useCoffeeSearchQuery,
} from "@/lib/search";

const VOLUME_COVER_HOLD_MS = 1480;
const VOLUME_REDUCED_HOLD_MS = 280;

const VOLUME_META: Record<
  CoffeeCategory,
  {
    number: string;
    title: string;
    badge?: string;
    coverClass: string;
    coverImage: string;
    objectPosClass: string;
  }
> = {
  hot: {
    number: "Volume I",
    title: "Hot & Warm Coffees",
    coverClass: "volume-hardcover-hot",
    coverImage: "/images/covers/volume-hot.png",
    objectPosClass: "sm:object-[100%_72%]",
  },
  cold: {
    number: "Volume II",
    title: "Cold & Iced Coffees",
    coverClass: "volume-hardcover-cold",
    coverImage: "/images/covers/volume-cold.png",
    objectPosClass: "sm:object-[100%_55%]",
  },
  alcoholic: {
    number: "Volume III",
    title: "Alcoholic Coffees",
    badge: "18+",
    coverClass: "volume-hardcover-alcoholic",
    coverImage: "/images/covers/volume-alcoholic.png",
    objectPosClass: "sm:object-[100%_54%]",
  },
};

function subscribeDesktopMedia(callback: () => void) {
  const media = window.matchMedia("(min-width: 768px)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function getDesktopMediaSnapshot() {
  return window.matchMedia("(min-width: 768px)").matches;
}

export function CoffeeBook() {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const isDesktop = useSyncExternalStore(
    subscribeDesktopMedia,
    getDesktopMediaSnapshot,
    () => false,
  );

  const [chapter, setChapter] = useState<CoffeeCategory>("hot");
  const [subCategory, setSubCategory] = useState<string>("all");
  const [drinkIndex, setDrinkIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [flippedSlugs, setFlippedSlugs] = useState<Record<string, boolean>>({});
  const searchParams = useSearchParams();
  const query = useCoffeeSearchQuery();
  const [volumeSeq, setVolumeSeq] = useState(0);
  const [showVolumeCover, setShowVolumeCover] = useState(false);
  const [volumeAnnouncement, setVolumeAnnouncement] = useState("");

  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const coverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const perSpread = isDesktop ? 2 : 1;

  useEffect(() => {
    return () => {
      if (coverTimerRef.current) {
        clearTimeout(coverTimerRef.current);
      }
    };
  }, []);

  const allInChapter = useMemo(
    () => COFFEES.filter((drink) => drink.category === chapter),
    [chapter],
  );

  const subCategories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const drink of allInChapter) {
      counts.set(drink.subCategory, (counts.get(drink.subCategory) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([name, count]) => ({
      name,
      count,
    }));
  }, [allInChapter]);

  const chapterDrinks = useMemo(
    () =>
      subCategory === "all"
        ? allInChapter
        : allInChapter.filter((drink) => drink.subCategory === subCategory),
    [allInChapter, subCategory],
  );

  const activeChapterMeta = useMemo(
    () => COFFEE_CHAPTERS.find((item) => item.id === chapter)!,
    [chapter],
  );

  const spreadStart = useMemo(() => {
    const clamped = Math.min(drinkIndex, Math.max(0, chapterDrinks.length - 1));
    return Math.floor(clamped / perSpread) * perSpread;
  }, [drinkIndex, chapterDrinks.length, perSpread]);

  const visibleDrinks = useMemo(
    () => chapterDrinks.slice(spreadStart, spreadStart + perSpread),
    [chapterDrinks, spreadStart, perSpread],
  );

  const findFirstMatch = useCallback((rawQuery: string): CoffeeEntry | undefined => {
    const trimmed = rawQuery.trim().toLowerCase();
    if (!trimmed) return undefined;
    return COFFEES.find((drink) =>
      [
        drink.name,
        drink.subCategory,
        drink.description,
        drink.roast,
        drink.origin,
        drink.milk,
        drink.temperature,
        drink.body,
        ...drink.flavorNotes,
      ]
        .join(" ")
        .toLowerCase()
        .includes(trimmed),
    );
  }, []);

  useEffect(() => {
    const qParam = searchParams.get("q");
    if (qParam && qParam !== getCoffeeSearchQuery()) {
      setCoffeeSearchQuery(qParam, true);
    }
  }, [searchParams]);

  useEffect(() => {
    return subscribeCoffeeSearchCommit((nextQuery) => {
      const firstMatch = findFirstMatch(nextQuery);
      if (!firstMatch) return;
      const drinksInCategory = COFFEES.filter(
        (item) => item.category === firstMatch.category,
      );
      const targetIdx = drinksInCategory.findIndex(
        (item) => item.slug === firstMatch.slug,
      );
      if (targetIdx === -1) return;

      setChapter((prevChapter) => {
        if (firstMatch.category !== prevChapter) {
          if (coverTimerRef.current) {
            clearTimeout(coverTimerRef.current);
          }
          const meta = COFFEE_CHAPTERS.find(
            (c) => c.id === firstMatch.category,
          );
          const count = COFFEES.filter(
            (c) => c.category === firstMatch.category,
          ).length;
          const vol = VOLUME_META[firstMatch.category];
          setVolumeSeq((prev) => prev + 1);
          setShowVolumeCover(true);
          setVolumeAnnouncement(
            `Opened ${vol.number}, ${vol.title}, ${count} drinks${meta?.badge ? `, ${meta.badge}` : ""}.`,
          );
          coverTimerRef.current = setTimeout(
            () => {
              setShowVolumeCover(false);
              coverTimerRef.current = null;
            },
            prefersReducedMotion ? VOLUME_REDUCED_HOLD_MS : VOLUME_COVER_HOLD_MS,
          );
        }
        return firstMatch.category;
      });
      setSubCategory("all");
      setDrinkIndex(targetIdx);
    });
  }, [findFirstMatch, prefersReducedMotion]);

  const normalizedQuery = query.trim().toLowerCase();
  const searchMatches = useMemo(() => {
    if (!normalizedQuery) return [];
    return COFFEES.filter((drink) => {
      const haystack = [
        drink.name,
        drink.subCategory,
        drink.description,
        drink.roast,
        drink.origin,
        drink.milk,
        drink.temperature,
        drink.body,
        ...drink.flavorNotes,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [normalizedQuery]);

  const canGoPrev = spreadStart > 0;
  const canGoNext = spreadStart + perSpread < chapterDrinks.length;

  function stepPage(delta: -1 | 1) {
    setDirection(delta);
    setDrinkIndex((prev) => {
      const currentSpread = Math.floor(
        Math.min(prev, Math.max(0, chapterDrinks.length - 1)) / perSpread,
      ) * perSpread;
      const nextSpread = currentSpread + delta * perSpread;
      const maxSpread =
        Math.floor(Math.max(0, chapterDrinks.length - 1) / perSpread) *
        perSpread;
      return Math.max(0, Math.min(maxSpread, nextSpread));
    });
  }

  function triggerVolumeTransition(nextChapter: CoffeeCategory) {
    if (coverTimerRef.current) {
      clearTimeout(coverTimerRef.current);
    }
    const meta = COFFEE_CHAPTERS.find((c) => c.id === nextChapter);
    const count = COFFEES.filter((c) => c.category === nextChapter).length;
    const vol = VOLUME_META[nextChapter];

    setVolumeSeq((prev) => prev + 1);
    setShowVolumeCover(true);
    setVolumeAnnouncement(
      `Opened ${vol.number}, ${vol.title}, ${count} drinks${meta?.badge ? `, ${meta.badge}` : ""}.`,
    );

    coverTimerRef.current = setTimeout(
      () => {
        setShowVolumeCover(false);
        coverTimerRef.current = null;
      },
      prefersReducedMotion ? VOLUME_REDUCED_HOLD_MS : VOLUME_COVER_HOLD_MS,
    );
  }

  function handleSelectChapter(nextChapter: CoffeeCategory) {
    if (nextChapter === chapter && subCategory === "all") return;
    const currentOrder = COFFEE_CHAPTERS.findIndex((c) => c.id === chapter);
    const nextOrder = COFFEE_CHAPTERS.findIndex((c) => c.id === nextChapter);
    setDirection(nextOrder >= currentOrder ? 1 : -1);
    if (nextChapter !== chapter) {
      triggerVolumeTransition(nextChapter);
    }
    setChapter(nextChapter);
    setSubCategory("all");
    setDrinkIndex(0);
  }

  function handleSelectSubCategory(nextSub: string) {
    if (nextSub === subCategory) return;
    setDirection(1);
    setSubCategory(nextSub);
    setDrinkIndex(0);
  }

  function jumpToDrink(drink: CoffeeEntry) {
    const drinksInCategory = COFFEES.filter(
      (item) => item.category === drink.category,
    );
    const targetIdx = drinksInCategory.findIndex(
      (item) => item.slug === drink.slug,
    );
    if (targetIdx === -1) return;

    const currentOrder = COFFEE_CHAPTERS.findIndex((c) => c.id === chapter);
    const nextOrder = COFFEE_CHAPTERS.findIndex(
      (c) => c.id === drink.category,
    );
    const nextDir =
      drink.category !== chapter
        ? nextOrder >= currentOrder
          ? 1
          : -1
        : targetIdx >= spreadStart
          ? 1
          : -1;

    if (drink.category !== chapter) {
      triggerVolumeTransition(drink.category);
    }
    setDirection(nextDir);
    setChapter(drink.category);
    setSubCategory("all");
    setDrinkIndex(targetIdx);
  }

  function handleToggleFlip(slug: string) {
    setFlippedSlugs((prev) => ({
      ...prev,
      [slug]: !prev[slug],
    }));
  }

  function handleBookKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const target = event.target;
    if (
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement
    ) {
      return;
    }

    if (event.key === "ArrowRight") {
      event.preventDefault();
      if (canGoNext) stepPage(1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      if (canGoPrev) stepPage(-1);
    }
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.target instanceof Element && event.target.closest("button, a, input")) {
      swipeStartRef.current = null;
      return;
    }
    swipeStartRef.current = { x: event.clientX, y: event.clientY };
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    if (!swipeStartRef.current) return;
    const dx = event.clientX - swipeStartRef.current.x;
    const dy = event.clientY - swipeStartRef.current.y;
    swipeStartRef.current = null;

    if (Math.abs(dx) < 48 || Math.abs(dx) <= Math.abs(dy)) return;
    if (dx < 0 && canGoNext) {
      stepPage(1);
    } else if (dx > 0 && canGoPrev) {
      stepPage(-1);
    }
  }

  const startPageNum = spreadStart + 1;
  const endPageNum = Math.min(
    spreadStart + visibleDrinks.length,
    chapterDrinks.length,
  );
  const pageCounterText =
    startPageNum === endPageNum
      ? `Page ${startPageNum} of ${chapterDrinks.length}`
      : `Pages ${startPageNum}–${endPageNum} of ${chapterDrinks.length}`;

  const spreadKey = `${chapter}-${spreadStart}-${perSpread}`;
  const activeVolumeMeta = VOLUME_META[chapter];

  return (
    <section
      id="coffee-book"
      aria-labelledby="coffee-book-heading"
      className="reveal-up scroll-mt-28 overflow-x-clip"
    >
      <div role="status" aria-live="polite" className="sr-only">
        {volumeAnnouncement}
      </div>
      <div className="max-w-2xl">
        <div className="flex flex-wrap items-center gap-2">
          <BookOpen className="h-4 w-4 text-accent-text" aria-hidden="true" />
          <p className="text-xs font-medium uppercase tracking-widest text-accent-text">
            The Coffee Book
          </p>
        </div>
        <h2
          id="coffee-book-heading"
          className="mt-2 text-3xl font-semibold tracking-tight text-fg sm:text-4xl"
        >
          Flip through {COFFEES.length} classic &amp; modern drinks
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-fg-muted sm:text-base">
          Turn pages by button, swipe, or arrow keys, or use the search bar above
          to jump straight to any drink.
        </p>
      </div>

      {/* Chapter tabs */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Coffee Book chapters"
          className="flex flex-wrap gap-2"
        >
          {COFFEE_CHAPTERS.map((tab) => {
            const count = COFFEES.filter((c) => c.category === tab.id).length;
            const selected = chapter === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={selected}
                onClick={() => handleSelectChapter(tab.id)}
                className={
                  selected
                    ? "inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-accent-border bg-accent px-4 py-1.5 text-sm font-medium text-accent-ink shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                    : "inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-border bg-bg-elevated px-4 py-1.5 text-sm font-medium text-fg-muted transition-colors hover:border-accent-border hover:text-fg motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                }
              >
                <span>{tab.label}</span>
                {tab.badge && (
                  <span className="rounded-full border border-current/25 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide">
                    18+
                  </span>
                )}
                <span className="text-xs opacity-75">({count})</span>
              </button>
            );
          })}
        </div>

        <p className="text-xs text-fg-muted sm:text-sm">
          {activeChapterMeta.description}
        </p>
      </div>

      {/* Sub-category filter chips */}
      {subCategories.length > 1 && (
        <div
          role="group"
          aria-label="Filter chapter by sub-category"
          className="mt-3.5 flex flex-wrap items-center gap-2"
        >
          <Chip
            variant="outline"
            selected={subCategory === "all"}
            onClick={() => handleSelectSubCategory("all")}
          >
            All ({allInChapter.length})
          </Chip>
          {subCategories.map((sub) => (
            <Chip
              key={sub.name}
              variant="outline"
              selected={subCategory === sub.name}
              onClick={() => handleSelectSubCategory(sub.name)}
            >
              {sub.name} ({sub.count})
            </Chip>
          ))}
        </div>
      )}

      {/* Search jump pills when query matches */}
      {normalizedQuery && searchMatches.length > 0 && (
        <div
          aria-live="polite"
          className="mt-4 flex flex-wrap items-center gap-2"
        >
          <span className="text-xs font-medium text-fg-muted">
            {searchMatches.length} match{searchMatches.length === 1 ? "" : "es"}:
          </span>
          {searchMatches.slice(0, 6).map((match) => {
            const isCurrentlyVisible = visibleDrinks.some(
              (v) => v.slug === match.slug,
            );
            return (
              <Chip
                key={match.slug}
                variant="outline"
                selected={isCurrentlyVisible}
                onClick={() => jumpToDrink(match)}
              >
                {match.name}
              </Chip>
            );
          })}
        </div>
      )}

      {/* Book cover + spread container */}
      <div
        role="region"
        aria-roledescription="book"
        aria-label="Coffee Book pages. Use Left and Right arrow keys or swipe to turn pages."
        tabIndex={0}
        onKeyDown={handleBookKeyDown}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        className="book-cover mt-5 rounded-3xl p-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg sm:p-6"
      >
        {normalizedQuery && searchMatches.length === 0 ? (
          <div className="book-page-front flex min-h-[320px] flex-col items-center justify-center rounded-2xl p-6 text-center">
            <p className="font-serif text-2xl font-semibold text-fg">
              No drinks matched &ldquo;{query.trim()}&rdquo;
            </p>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-fg-muted">
              Try searching for a flavor like &ldquo;caramel&rdquo; or
              &ldquo;cocoa&rdquo;, a style like &ldquo;cold brew&rdquo;, or
              clear your search to browse every chapter.
            </p>
            <Button
              variant="primary"
              size="sm"
              className="mt-5"
              onClick={() => setCoffeeSearchQuery("")}
            >
              Clear search
            </Button>
          </div>
        ) : (
          <div className="book-stage-perspective relative py-1">
            <AnimatePresence mode="popLayout" initial={false} custom={direction}>
              <motion.div
                key={`${chapter}-${volumeSeq}`}
                custom={direction}
                initial={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : {
                        opacity: 0,
                        scale: 0.95,
                        x: direction > 0 ? 20 : -20,
                      }
                }
                animate={
                  prefersReducedMotion
                    ? { opacity: 1 }
                    : {
                        opacity: 1,
                        scale: 1,
                        x: 0,
                      }
                }
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : {
                        opacity: 0,
                        scale: 0.94,
                        rotateY: direction > 0 ? -18 : 18,
                        x: direction > 0 ? -24 : 24,
                        pointerEvents: "none",
                      }
                }
                transition={
                  prefersReducedMotion
                    ? { duration: 0.18 }
                    : { duration: 0.44, ease: [0.25, 1, 0.5, 1] }
                }
                style={
                  prefersReducedMotion
                    ? undefined
                    : {
                        transformPerspective: 1600,
                        transformStyle: "preserve-3d",
                      }
                }
                className="relative"
              >
                <motion.div
                  initial={
                    showVolumeCover && volumeSeq > 0 && !prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 1 }
                  }
                  animate={{ opacity: 1 }}
                  transition={
                    showVolumeCover && volumeSeq > 0 && !prefersReducedMotion
                      ? { delay: 0.56, duration: 0.36, ease: "easeOut" }
                      : { duration: 0.16 }
                  }
                  className="book-perspective relative"
                >
                  {/* Subtle center spine on desktop 2-page spreads */}
                  <div
                    aria-hidden="true"
                    className="book-spine-shadow pointer-events-none absolute inset-y-2 left-1/2 z-20 hidden w-4 -translate-x-1/2 md:block"
                  />

                  <AnimatePresence mode="popLayout" initial={false} custom={direction}>
                    <motion.div
                      key={spreadKey}
                      custom={direction}
                      initial={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : {
                              opacity: 0.25,
                              rotateY: direction > 0 ? 16 : -16,
                            }
                      }
                      animate={
                        prefersReducedMotion
                          ? { opacity: 1 }
                          : {
                              opacity: 1,
                              rotateY: 0,
                            }
                      }
                      exit={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : {
                              opacity: 0,
                              rotateY: direction > 0 ? -16 : 16,
                            }
                      }
                      transition={
                        prefersReducedMotion
                          ? { duration: 0.16 }
                          : { duration: 0.34, ease: [0.22, 1, 0.36, 1] }
                      }
                      style={
                        prefersReducedMotion
                          ? undefined
                          : { transformPerspective: 1400 }
                      }
                      className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5"
                    >
                      {visibleDrinks.map((drink, offset) => (
                        <CoffeeBookPageCard
                          key={drink.slug}
                          coffee={drink}
                          pageNumber={spreadStart + offset + 1}
                          isFlipped={Boolean(flippedSlugs[drink.slug])}
                          onToggleFlip={handleToggleFlip}
                        />
                      ))}
                    </motion.div>
                  </AnimatePresence>
                </motion.div>

                {/* Tactile Volume Hardcover Front Cover */}
                {showVolumeCover && volumeSeq > 0 && (
                  <motion.div
                    key={`cover-${chapter}-${volumeSeq}`}
                    aria-hidden="true"
                    data-volume-cover={chapter}
                    initial={
                      prefersReducedMotion
                        ? { opacity: 1, scale: 1 }
                        : { rotateY: 0, scale: 1, x: 0, opacity: 1 }
                    }
                    animate={
                      prefersReducedMotion
                        ? { opacity: 0, scale: 1.01 }
                        : {
                            rotateY: [0, 0, -76, -110],
                            scale: [1, 1, 0.86, 0.78],
                            x: [0, 0, -14, -28],
                            opacity: [1, 1, 1, 0],
                          }
                    }
                    transition={
                      prefersReducedMotion
                        ? { duration: 0.26, ease: "easeOut" }
                        : {
                            duration: 1.44,
                            times: [0, 0.4, 0.86, 1],
                            ease: [0.25, 1, 0.5, 1],
                          }
                    }
                    style={
                      prefersReducedMotion
                        ? undefined
                        : {
                            transformOrigin: "left center",
                            transformPerspective: 3600,
                            backfaceVisibility: "hidden",
                            WebkitBackfaceVisibility: "hidden",
                          }
                    }
                    className={`volume-hardcover ${activeVolumeMeta.coverClass} pointer-events-none absolute inset-0 z-30 flex flex-col justify-between overflow-hidden rounded-2xl p-6 sm:p-10`}
                  >
                    <Image
                      src={activeVolumeMeta.coverImage}
                      alt=""
                      fill
                      unoptimized
                      priority
                      className={`pointer-events-none object-cover object-right-bottom ${activeVolumeMeta.objectPosClass}`}
                    />
                    <div
                      aria-hidden="true"
                      className="volume-art-scrim pointer-events-none absolute inset-0"
                    />

                    <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 pl-3">
                      <span className="text-xs font-semibold uppercase tracking-[0.22em] text-accent-text">
                        {activeVolumeMeta.number}
                      </span>
                      <div className="flex items-center gap-2">
                        {activeVolumeMeta.badge && (
                          <span className="rounded-full border border-accent-border bg-accent-soft px-2.5 py-0.5 text-[11px] font-semibold text-accent-text">
                            {activeVolumeMeta.badge}
                          </span>
                        )}
                        <span className="rounded-full border border-border bg-bg-elevated px-3 py-0.5 text-xs font-medium text-fg">
                          {allInChapter.length} Drinks
                        </span>
                      </div>
                    </div>

                    <div className="relative z-10 my-auto max-w-xl pl-3">
                      <div className="mb-4 h-px w-16 bg-accent/50" />
                      <p className="font-serif text-3xl font-semibold tracking-tight text-fg sm:text-5xl">
                        {activeVolumeMeta.title}
                      </p>
                      <p className="mt-3 text-sm leading-relaxed text-fg-muted sm:text-base">
                        {activeChapterMeta.description}
                      </p>
                      <div className="mt-5 h-px w-24 bg-border" />
                    </div>

                    <div className="relative z-10 flex items-center justify-between pl-3 text-xs uppercase tracking-[0.18em] text-fg-muted">
                      <span>Brewpath Edition</span>
                      <span>Opening pages 1–{perSpread}...</span>
                    </div>
                  </motion.div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        )}

        {/* Book navigation bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => stepPage(-1)}
            disabled={!canGoPrev}
            aria-label="Previous Coffee Book page"
            className="border border-border bg-bg-elevated"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Previous</span>
          </Button>

          <p
            aria-live="polite"
            className="order-first w-full text-center text-xs font-medium tracking-wide text-fg-muted sm:order-none sm:w-auto sm:text-sm"
          >
            <span className="font-semibold text-fg">{pageCounterText}</span>
            <span className="mx-2 opacity-50">·</span>
            <span>{activeChapterMeta.label}</span>
          </p>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => stepPage(1)}
            disabled={!canGoNext}
            aria-label="Next Coffee Book page"
            className="border border-border bg-bg-elevated"
          >
            <span>Next</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </section>
  );
}
