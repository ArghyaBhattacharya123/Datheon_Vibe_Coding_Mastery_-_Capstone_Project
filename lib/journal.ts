import { z } from "zod";
import { createClient } from "@/lib/supabase/client";

export interface BrewEntry {
  id: string;
  user_id: string;
  drink_slug: string;
  drink_name: string;
  recommendation_id: string | null;
  rating: number | null;
  notes: string | null;
  created_at: string;
}

export const brewEntrySchema = z.object({
  drink_slug: z.string().min(1, "Please choose a drink from the Coffee Book."),
  drink_name: z.string().min(1),
  rating: z
    .number()
    .int()
    .min(1, "Please select a rating from 1 to 5 stars.")
    .max(5, "Please select a rating from 1 to 5 stars."),
  notes: z
    .string()
    .trim()
    .max(600, "Tasting notes must be 600 characters or less."),
});

/**
 * Merges an incoming brew entry row cleanly by `id` (updating if already present,
 * otherwise prepending and sorting descending by `created_at`).
 */
export function mergeUniqueBrewEntry(
  entries: BrewEntry[],
  incoming: BrewEntry,
): BrewEntry[] {
  const existingIndex = entries.findIndex((item) => item.id === incoming.id);
  if (existingIndex !== -1) {
    const next = [...entries];
    next[existingIndex] = incoming;
    return next.sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );
  }
  return [incoming, ...entries].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );
}

/**
 * Inserts a new `brew_entries` row for the currently signed-in Supabase user.
 */
export async function insertBrewEntry(input: {
  drink_slug: string;
  drink_name: string;
  rating: number;
  notes: string;
  recommendation_id?: string | null;
}): Promise<{
  data: BrewEntry | null;
  error: string | null;
  unauthenticated?: boolean;
}> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      data: null,
      error: "Please sign in to save entries to your Brew Journal.",
      unauthenticated: true,
    };
  }

  const { data, error } = await supabase
    .from("brew_entries")
    .insert({
      drink_slug: input.drink_slug,
      drink_name: input.drink_name,
      rating: input.rating,
      notes: input.notes.trim() || null,
      recommendation_id: input.recommendation_id ?? null,
    })
    .select(
      "id, user_id, drink_slug, drink_name, recommendation_id, rating, notes, created_at",
    )
    .single();

  if (error) {
    return {
      data: null,
      error: "Unable to save this brew entry right now. Please try again.",
    };
  }

  return { data: data as BrewEntry, error: null };
}
