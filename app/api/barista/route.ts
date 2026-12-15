import { NextResponse } from "next/server";
import {
  baristaPreferencesSchema,
  recommendWithRules,
} from "@/lib/barista-rules";
import { createClient } from "@/lib/supabase/server";

/**
 * Deterministic Rules-Based AI Barista endpoint.
 * Validates preferences with Zod and logs matches to `recommendations` when authenticated.
 */
export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  const parsed = baristaPreferencesSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ??
          "Invalid barista preference payload.",
      },
      { status: 400 },
    );
  }

  const result = recommendWithRules(parsed.data);

  let recommendationId: string | null = null;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { data: savedRow } = await supabase
        .from("recommendations")
        .insert({
          mood: parsed.data.mood,
          preferences: parsed.data,
          recommended_slug: result.primary.slug,
          source: "rules",
        })
        .select("id")
        .single();

      recommendationId = savedRow?.id ?? null;
    }
  } catch {
    // Do not fail recommendation delivery if optional persistence encounters an issue
  }

  return NextResponse.json({
    primary: result.primary,
    alternatives: result.alternatives,
    explanation: result.explanation,
    source: result.source,
    safeCount: result.safeCandidatePool.length,
    recommendationId,
  });
}
