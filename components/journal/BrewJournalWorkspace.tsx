"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Check,
  NotebookPen,
  Pencil,
  Radio,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { CoffeeVisual } from "@/components/ui/CoffeeVisual";
import { GlassCard } from "@/components/ui/GlassCard";
import { COFFEE_CHAPTERS, COFFEES, type CoffeeEntry } from "@/data/coffees";
import { useSupabaseUser } from "@/lib/auth";
import { cn } from "@/lib/cn";
import {
  brewEntrySchema,
  insertBrewEntry,
  mergeUniqueBrewEntry,
  type BrewEntry,
} from "@/lib/journal";
import { createClient } from "@/lib/supabase/client";

interface BrewJournalWorkspaceProps {
  initialUserId: string;
  initialUserEmail: string;
}

function StarRatingSelector({
  value,
  onChange,
  label,
}: {
  value: number;
  onChange: (rating: number) => void;
  label: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex items-center gap-1"
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const active = star <= value;
        return (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            aria-label={`Rate ${star} out of 5 stars`}
            aria-pressed={value === star}
            className={cn(
              "inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
              active
                ? "border-accent-border bg-accent-soft text-accent-text"
                : "border-border bg-bg text-fg-muted hover:border-accent-border hover:text-fg",
            )}
          >
            <Star
              className={cn("h-4 w-4", active && "fill-current")}
              aria-hidden="true"
            />
          </button>
        );
      })}
      <span className="ml-2 text-xs font-medium text-fg-muted">
        {value}/5
      </span>
    </div>
  );
}

function formatEntryDate(iso: string): string {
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

export function BrewJournalWorkspace({
  initialUserId,
  initialUserEmail,
}: BrewJournalWorkspaceProps) {
  const router = useRouter();
  const { user, loading: authLoading } = useSupabaseUser();
  const activeUserId = user?.id ?? initialUserId;
  const activeEmail = user?.email ?? initialUserEmail;

  const [entries, setEntries] = useState<BrewEntry[]>([]);
  const [fetching, setFetching] = useState(true);
  const [realtimeLive, setRealtimeLive] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Create form state
  const [drinkQuery, setDrinkQuery] = useState("");
  const [selectedSlug, setSelectedSlug] = useState<string>(
    COFFEES[0]?.slug ?? "espresso-solo",
  );
  const [rating, setRating] = useState<number>(5);
  const [notes, setNotes] = useState<string>("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdBanner, setCreatedBanner] = useState(false);

  // Inline edit & delete state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRating, setEditRating] = useState<number>(5);
  const [editNotes, setEditNotes] = useState<string>("");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const coffeeMap = useMemo(() => {
    const map = new Map<string, CoffeeEntry>();
    for (const item of COFFEES) {
      map.set(item.slug, item);
    }
    return map;
  }, []);

  const filteredCoffees = useMemo(() => {
    const q = drinkQuery.trim().toLowerCase();
    if (!q) return COFFEES;
    return COFFEES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.subCategory.toLowerCase().includes(q) ||
        c.flavorNotes.some((n) => n.toLowerCase().includes(q)),
    );
  }, [drinkQuery]);

  const effectiveSlug = useMemo(() => {
    if (filteredCoffees.some((c) => c.slug === selectedSlug)) {
      return selectedSlug;
    }
    return filteredCoffees[0]?.slug ?? selectedSlug;
  }, [filteredCoffees, selectedSlug]);

  const selectedCoffee =
    coffeeMap.get(effectiveSlug) ?? COFFEES[0];

  // Enforce client session guard if signed out in another tab
  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/?redirectedFrom=%2Fjournal#auth-gateway");
    }
  }, [authLoading, user, router]);

  // Initial fetch + Supabase Realtime subscription for the authenticated user's rows
  useEffect(() => {
    if (!activeUserId) return;

    let active = true;
    const supabase = createClient();

    async function loadJournal() {
      const {
        data: { user: verifiedUser },
      } = await supabase.auth.getUser();

      if (!active) return;

      if (!verifiedUser) {
        router.replace("/?redirectedFrom=%2Fjournal#auth-gateway");
        return;
      }

      const { data, error } = await supabase
        .from("brew_entries")
        .select(
          "id, user_id, drink_slug, drink_name, recommendation_id, rating, notes, created_at",
        )
        .eq("user_id", verifiedUser.id)
        .order("created_at", { ascending: false });

      if (!active) return;

      if (error) {
        setErrorMessage("Could not load your saved journal entries right now.");
      } else {
        setEntries((data ?? []) as BrewEntry[]);
        setErrorMessage(null);
      }
      setFetching(false);
    }

    void loadJournal();

    const channel = supabase
      .channel(`brew_entries_${activeUserId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "brew_entries",
          filter: `user_id=eq.${activeUserId}`,
        },
        (payload) => {
          if (!active) return;
          if (
            payload.eventType === "INSERT" ||
            payload.eventType === "UPDATE"
          ) {
            const nextRow = payload.new as BrewEntry;
            setEntries((prev) => mergeUniqueBrewEntry(prev, nextRow));
          } else if (payload.eventType === "DELETE") {
            const deletedId = (payload.old as { id?: string }).id;
            if (deletedId) {
              setEntries((prev) => prev.filter((item) => item.id !== deletedId));
            }
          }
        },
      )
      .subscribe((status) => {
        if (!active) return;
        setRealtimeLive(status === "SUBSCRIBED");
      });

    return () => {
      active = false;
      setRealtimeLive(false);
      void supabase.removeChannel(channel);
    };
  }, [activeUserId, router]);

  async function handleCreateEntry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || !selectedCoffee) return;

    const parsed = brewEntrySchema.safeParse({
      drink_slug: selectedCoffee.slug,
      drink_name: selectedCoffee.name,
      rating,
      notes,
    });

    if (!parsed.success) {
      setFormError(
        parsed.error.issues[0]?.message ?? "Please review your journal entry.",
      );
      return;
    }

    setFormError(null);
    setSubmitting(true);

    const result = await insertBrewEntry({
      drink_slug: parsed.data.drink_slug,
      drink_name: parsed.data.drink_name,
      rating: parsed.data.rating,
      notes: parsed.data.notes,
    });

    setSubmitting(false);

    if (result.unauthenticated) {
      router.replace("/?redirectedFrom=%2Fjournal#auth-gateway");
      return;
    }

    if (result.error || !result.data) {
      setFormError(result.error ?? "Unable to save this brew entry.");
      return;
    }

    setEntries((prev) => mergeUniqueBrewEntry(prev, result.data!));
    setNotes("");
    setRating(5);
    setCreatedBanner(true);
    setTimeout(() => setCreatedBanner(false), 2200);
  }

  function startEditing(entry: BrewEntry) {
    setEditingId(entry.id);
    setEditRating(entry.rating ?? 5);
    setEditNotes(entry.notes ?? "");
    setErrorMessage(null);
  }

  function cancelEditing() {
    setEditingId(null);
    setEditNotes("");
  }

  async function handleSaveEdit(entryId: string) {
    if (savingId) return;
    const trimmedNotes = editNotes.trim();
    if (trimmedNotes.length > 600) {
      setErrorMessage("Tasting notes must be 600 characters or less.");
      return;
    }

    setSavingId(entryId);
    setErrorMessage(null);

    const supabase = createClient();
    const { data, error } = await supabase
      .from("brew_entries")
      .update({
        rating: editRating,
        notes: trimmedNotes || null,
      })
      .eq("id", entryId)
      .eq("user_id", activeUserId)
      .select(
        "id, user_id, drink_slug, drink_name, recommendation_id, rating, notes, created_at",
      )
      .single();

    setSavingId(null);

    if (error || !data) {
      setErrorMessage("Unable to update this entry. Please try again.");
      return;
    }

    setEntries((prev) => mergeUniqueBrewEntry(prev, data as BrewEntry));
    setEditingId(null);
  }

  async function handleDelete(entry: BrewEntry) {
    if (deletingId) return;

    const previousEntries = entries;
    setDeletingId(entry.id);
    setErrorMessage(null);
    setEntries((prev) => prev.filter((item) => item.id !== entry.id));

    const supabase = createClient();
    const { error } = await supabase
      .from("brew_entries")
      .delete()
      .eq("id", entry.id)
      .eq("user_id", activeUserId);

    setDeletingId(null);

    if (error) {
      setEntries(previousEntries);
      setErrorMessage("Could not delete that entry. Your list was restored.");
    } else if (editingId === entry.id) {
      setEditingId(null);
    }
  }

  const ratedEntries = entries.filter((e) => typeof e.rating === "number");
  const averageRating =
    ratedEntries.length > 0
      ? (
          ratedEntries.reduce((sum, item) => sum + (item.rating ?? 0), 0) /
          ratedEntries.length
        ).toFixed(1)
      : "--";

  return (
    <section
      aria-labelledby="journal-heading"
      className="reveal-up flex flex-col gap-8"
    >
      {/* Header strip */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <NotebookPen
              className="h-4 w-4 text-accent-text"
              aria-hidden="true"
            />
            <span className="text-xs font-medium uppercase tracking-widest text-accent-text">
              Personal Tasting Log
            </span>
            <Chip variant={realtimeLive ? "accent" : "outline"}>
              <Radio className="mr-1 h-3 w-3" aria-hidden="true" />
              {realtimeLive ? "Realtime Sync · Live" : "Connecting Sync"}
            </Chip>
          </div>
          <h1
            id="journal-heading"
            className="mt-2 font-serif text-3xl font-semibold tracking-tight text-fg sm:text-4xl"
          >
            Brew Journal
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-fg-muted sm:text-base">
            Private tasting notes, 1–5 star ratings, and Coffee Book bookmarks
            isolated strictly to{" "}
            <span className="font-medium text-fg">{activeEmail}</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="liquid-glass rounded-2xl px-4 py-2 text-left">
            <p className="text-[11px] uppercase tracking-wider text-fg-muted">
              Logged Pours
            </p>
            <p className="font-serif text-lg font-semibold tabular-nums text-fg">
              {entries.length}
            </p>
          </div>
          <div className="liquid-glass rounded-2xl px-4 py-2 text-left">
            <p className="text-[11px] uppercase tracking-wider text-fg-muted">
              Avg Rating
            </p>
            <p className="font-serif text-lg font-semibold tabular-nums text-fg">
              {averageRating}
            </p>
          </div>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-2xl border border-danger-border bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
        >
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Create New Brew Entry */}
        <GlassCard
          padding="lg"
          className="min-w-0 lg:sticky lg:top-24 lg:col-span-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif text-2xl font-semibold text-fg">
              Log a Tasting Note
            </h2>
            {createdBanner && (
              <span
                role="status"
                aria-live="polite"
                className="inline-flex items-center gap-1 rounded-full border border-accent-border bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-accent-text"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Saved
              </span>
            )}
          </div>

          <form
            noValidate
            onSubmit={handleCreateEntry}
            className="mt-5 flex flex-col gap-4"
          >
            {/* Quick drink search filter */}
            <div>
              <label
                htmlFor="journal-drink-filter"
                className="block text-xs font-medium uppercase tracking-wider text-fg-muted"
              >
                Filter Coffee Catalog
              </label>
              <div className="relative mt-1.5">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted"
                  aria-hidden="true"
                />
                <input
                  id="journal-drink-filter"
                  type="search"
                  value={drinkQuery}
                  onChange={(e) => setDrinkQuery(e.target.value)}
                  placeholder="Type a drink, flavor, or chapter..."
                  className="min-h-10 w-full rounded-xl border border-border bg-bg pl-9 pr-3 text-sm text-fg placeholder:text-fg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                />
              </div>
            </div>

            {/* Drink selector */}
            <div>
              <label
                htmlFor="journal-drink-select"
                className="block text-sm font-medium text-fg"
              >
                Select Coffee
              </label>
              <select
                id="journal-drink-select"
                value={effectiveSlug}
                onChange={(e) => setSelectedSlug(e.target.value)}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
              >
                {filteredCoffees.length === 0 ? (
                  <option value={selectedSlug}>No matching drinks</option>
                ) : (
                  COFFEE_CHAPTERS.map((chapter) => {
                    const groupItems = filteredCoffees.filter(
                      (c) => c.category === chapter.id,
                    );
                    if (groupItems.length === 0) return null;
                    return (
                      <optgroup key={chapter.id} label={chapter.label}>
                        {groupItems.map((drink) => (
                          <option key={drink.slug} value={drink.slug}>
                            {drink.name}
                          </option>
                        ))}
                      </optgroup>
                    );
                  })
                )}
              </select>
            </div>

            {/* Selected drink visual preview */}
            {selectedCoffee && (
              <div className="editorial-card flex items-center gap-4 rounded-2xl p-3.5">
                <CoffeeVisual
                  slug={selectedCoffee.slug}
                  category={selectedCoffee.category}
                  name={selectedCoffee.name}
                  size="sm"
                  className="shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-accent-text">
                    {selectedCoffee.subCategory}
                  </p>
                  <p className="truncate font-serif text-lg font-semibold text-fg">
                    {selectedCoffee.name}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-fg-muted">
                    {selectedCoffee.description}
                  </p>
                </div>
              </div>
            )}

            {/* Star rating */}
            <div>
              <span className="mb-1.5 block text-sm font-medium text-fg">
                Your Rating
              </span>
              <StarRatingSelector
                value={rating}
                onChange={setRating}
                label="New journal entry rating"
              />
            </div>

            {/* Tasting / brewing notes */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="journal-notes"
                  className="block text-sm font-medium text-fg"
                >
                  Tasting &amp; Brewing Notes
                </label>
                <span className="text-xs tabular-nums text-fg-muted">
                  {notes.length}/600
                </span>
              </div>
              <textarea
                id="journal-notes"
                rows={4}
                maxLength={600}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="How did it taste? Note roast aroma, sweetness, grind, or milk pairing..."
                className="mt-1.5 w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm leading-relaxed text-fg placeholder:text-fg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
              />
            </div>

            {formError && (
              <p
                role="alert"
                className="rounded-xl border border-danger-border bg-danger-soft px-3 py-2 text-xs font-medium text-danger"
              >
                {formError}
              </p>
            )}

            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={submitting || !selectedCoffee}
              className="w-full"
            >
              <span>{submitting ? "Saving Entry..." : "Log Brew Entry"}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </form>
        </GlassCard>

        {/* Right: User Entries Feed */}
        <div className="min-w-0 space-y-4 lg:col-span-7">
          {fetching ? (
            <GlassCard padding="lg">
              <p className="text-sm text-fg-muted">
                Fetching your personal brew entries...
              </p>
            </GlassCard>
          ) : entries.length === 0 ? (
            <GlassCard padding="lg" className="text-center">
              <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-full border border-accent-border bg-accent-soft text-accent-text">
                  <BookOpen className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="font-serif text-2xl font-semibold text-fg">
                  Your journal is waiting for its first cup
                </h2>
                <p className="text-sm leading-relaxed text-fg-muted">
                  Log any coffee using the form, or flip any card in the Coffee
                  Book and tap &ldquo;Save to Journal&rdquo;.
                </p>
                <Link
                  href="/explore"
                  className="mt-1 inline-flex min-h-10 items-center gap-2 rounded-full border border-accent-border bg-accent px-5 py-2 text-sm font-medium text-accent-ink shadow-sm transition-colors hover:bg-accent-hover motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span>Browse the Coffee Book</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </GlassCard>
          ) : (
            <ul className="flex flex-col gap-4" aria-label="Brew journal entries">
              {entries.map((entry) => {
                const coffee = coffeeMap.get(entry.drink_slug);
                const isEditing = editingId === entry.id;
                const isSaving = savingId === entry.id;
                const isDeleting = deletingId === entry.id;
                const displayRating = entry.rating ?? 5;

                return (
                  <li key={entry.id}>
                    <GlassCard padding="md" className="min-w-0">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                        <div className="flex shrink-0 items-center justify-center rounded-2xl border border-border bg-bg-elevated p-2">
                          <CoffeeVisual
                            slug={entry.drink_slug}
                            category={coffee?.category ?? "hot"}
                            name={entry.drink_name}
                            size="sm"
                          />
                        </div>

                        <div className="min-w-0 flex-1 space-y-2.5">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[11px] font-medium uppercase tracking-wider text-accent-text">
                                {coffee?.subCategory ?? "Saved Drink"}
                              </p>
                              <h3 className="font-serif text-xl font-semibold text-fg">
                                {entry.drink_name}
                              </h3>
                              <p className="mt-0.5 text-xs text-fg-muted">
                                {formatEntryDate(entry.created_at)}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              {!isEditing && (
                                <Button
                                  type="button"
                                  variant="glass"
                                  size="xs"
                                  onClick={() => startEditing(entry)}
                                  aria-label={`Edit entry for ${entry.drink_name}`}
                                >
                                  <Pencil
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  <span>Edit</span>
                                </Button>
                              )}
                              <Button
                                type="button"
                                variant="ghost"
                                size="xs"
                                disabled={isDeleting}
                                onClick={() => void handleDelete(entry)}
                                aria-label={`Delete entry for ${entry.drink_name}`}
                                className="border border-border hover:border-danger-border hover:bg-danger-soft hover:text-danger"
                              >
                                <Trash2
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                <span>{isDeleting ? "Removing..." : "Delete"}</span>
                              </Button>
                            </div>
                          </div>

                          {isEditing ? (
                            <div className="space-y-3 rounded-xl border border-border bg-bg-elevated p-3.5">
                              <div>
                                <span className="mb-1 block text-xs font-medium text-fg">
                                  Update Rating
                                </span>
                                <StarRatingSelector
                                  value={editRating}
                                  onChange={setEditRating}
                                  label={`Edit rating for ${entry.drink_name}`}
                                />
                              </div>
                              <div>
                                <label
                                  htmlFor={`edit-notes-${entry.id}`}
                                  className="mb-1 block text-xs font-medium text-fg"
                                >
                                  Update Notes
                                </label>
                                <textarea
                                  id={`edit-notes-${entry.id}`}
                                  rows={3}
                                  maxLength={600}
                                  value={editNotes}
                                  onChange={(e) => setEditNotes(e.target.value)}
                                  className="w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm text-fg placeholder:text-fg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                />
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <Button
                                  type="button"
                                  variant="primary"
                                  size="xs"
                                  disabled={isSaving}
                                  onClick={() => void handleSaveEdit(entry.id)}
                                >
                                  <Check
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  <span>
                                    {isSaving ? "Saving..." : "Save Changes"}
                                  </span>
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="xs"
                                  disabled={isSaving}
                                  onClick={cancelEditing}
                                >
                                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Cancel</span>
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <div
                                className="flex items-center gap-1"
                                aria-label={`Rated ${displayRating} out of 5 stars`}
                              >
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <Star
                                    key={star}
                                    className={cn(
                                      "h-4 w-4",
                                      star <= displayRating
                                        ? "fill-current text-accent-text"
                                        : "text-border",
                                    )}
                                    aria-hidden="true"
                                  />
                                ))}
                                <span className="ml-1.5 text-xs font-medium text-fg-muted">
                                  {displayRating}/5
                                </span>
                              </div>

                              {entry.notes ? (
                                <p className="text-sm leading-relaxed text-fg">
                                  {entry.notes}
                                </p>
                              ) : (
                                <p className="text-xs italic text-fg-muted">
                                  No tasting notes added yet.
                                </p>
                              )}

                              <div className="pt-1">
                                <Link
                                  href={`/order?drink=${encodeURIComponent(entry.drink_slug)}`}
                                  className="inline-flex items-center gap-1 text-xs font-medium text-accent-text underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                >
                                  <span>Order this drink again</span>
                                  <ArrowRight
                                    className="h-3 w-3"
                                    aria-hidden="true"
                                  />
                                </Link>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    </GlassCard>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
