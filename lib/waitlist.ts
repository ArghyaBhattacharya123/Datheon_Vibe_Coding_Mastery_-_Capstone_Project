import { z } from "zod";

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
 * Submits a Tasting Club waitlist signup through the rate-limited `/api/waitlist` endpoint.
 */
export async function submitWaitlistSignup(
  payload: Omit<WaitlistPayload, "consent">,
): Promise<WaitlistResult> {
  try {
    const response = await fetch("/api/waitlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: payload.name.trim(),
        email: payload.email.trim().toLowerCase(),
        ...(payload.mood ? { mood: payload.mood } : {}),
      }),
    });

    const data = (await response.json()) as WaitlistResult;
    return {
      ok: Boolean(data?.ok),
      alreadySubscribed: Boolean(data?.alreadySubscribed),
      message:
        data?.message ||
        (response.ok
          ? "Welcome to the Tasting Club! You're on the list."
          : "Unable to join the waitlist right now. Please try again shortly."),
    };
  } catch {
    return {
      ok: false,
      message:
        "Unable to join the waitlist right now. Please try again shortly.",
    };
  }
}
