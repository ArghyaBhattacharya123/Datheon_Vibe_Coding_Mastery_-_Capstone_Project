import { z } from "zod";

export const WAITLIST_MOODS = [
  "Bold",
  "Creamy",
  "Sweet",
  "Surprise me",
] as const;

export type WaitlistMood = (typeof WAITLIST_MOODS)[number];

export const waitlistSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter at least 2 characters for your name.")
    .max(80, "Name must be 80 characters or fewer."),
  email: z
    .string()
    .trim()
    .min(1, "Please enter your email address.")
    .pipe(z.email("Please enter a valid email address.")),
  favoriteMood: z.enum(WAITLIST_MOODS, {
    error: "Pick the coffee mood that sounds closest to you.",
  }),
  consent: z.literal(true, {
    error: "Please confirm you agree to receive preview updates.",
  }),
});

export type WaitlistInput = z.infer<typeof waitlistSchema>;

export interface WaitlistFormValues {
  name: string;
  email: string;
  favoriteMood: WaitlistMood | "";
  consent: boolean;
}

export interface WaitlistResult {
  ok: boolean;
  mode: "demo";
  message: string;
}

/**
 * Demo submission handler for Task 1.
 * Simulates a brief network delay without storing or transmitting user input.
 * Replace this body with a Supabase insert in Task 2.
 */
export async function submitWaitlist(
  input: WaitlistInput,
): Promise<WaitlistResult> {
  const parsed = waitlistSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      mode: "demo",
      message: "Please check the highlighted fields and try again.",
    };
  }

  await new Promise((resolve) => setTimeout(resolve, 650));

  return {
    ok: true,
    mode: "demo",
    message:
      "This is a preview — your signup is not saved yet. Database persistence will be added in Task 2.",
  };
}
