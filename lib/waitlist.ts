import { z } from "zod";
import { createClient } from "@/lib/supabase/client";

export const waitlistSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter your name (at least 2 characters).")
    .max(80, "Name must be 80 characters or less."),
  email: z
    .string()
    .trim()
    .min(1, "Please enter your email address.")
    .email("Please enter a valid email address."),
  mood: z.enum(["Bold", "Creamy", "Sweet", "Surprise me"]).optional(),
  consent: z.literal(true, {
    message: "Please agree to join the Tasting Club preview.",
  }),
});

export type WaitlistPayload = z.infer<typeof waitlistSchema>;

export interface WaitlistResult {
  ok: boolean;
  alreadySubscribed?: boolean;
  message: string;
}

/**
 * Inserts a Tasting Club waitlist signup directly into Supabase without `.select()`.
 * Treats Postgres unique violation (`23505`) as a friendly already-subscribed success state.
 */
export async function submitWaitlistSignup(
  payload: Omit<WaitlistPayload, "consent">
): Promise<WaitlistResult> {
  const supabase = createClient();

  const { error } = await supabase.from("waitlist").insert({
    name: payload.name.trim(),
    email: payload.email.trim().toLowerCase(),
    mood: payload.mood ?? null,
  });

  if (error) {
    if (error.code === "23505") {
      return {
        ok: true,
        alreadySubscribed: true,
        message: "You're already on the list!",
      };
    }

    return {
      ok: false,
      message: "Unable to join the waitlist right now. Please try again shortly.",
    };
  }

  return {
    ok: true,
    message: "Welcome to the Tasting Club! You're on the list.",
  };
}
