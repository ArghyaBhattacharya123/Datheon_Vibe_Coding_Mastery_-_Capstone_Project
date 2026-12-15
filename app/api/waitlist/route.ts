import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const MAX_BODY_BYTES = 4096;
const WAITLIST_WINDOW_MS = 15 * 60 * 1000;
const WAITLIST_MAX_REQUESTS = 5;

const waitlistApiSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Please enter your name (at least 2 characters).")
      .max(80, "Name must be 80 characters or less."),
    email: z
      .string()
      .trim()
      .min(1, "Please enter your email address.")
      .max(254, "Email address is too long.")
      .email("Please enter a valid email address."),
    mood: z.enum(["Bold", "Creamy", "Sweet", "Surprise me"]).optional(),
  })
  .strict();

// Fallback limiter used only if migration 007 (submit_waitlist_entry RPC) is not yet applied
const fallbackRateBuckets = new Map<
  string,
  { count: number; windowStart: number }
>();

function computeIpHash(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");
  const rawIp =
    forwarded?.split(",")[0]?.trim() || realIp?.trim() || "127.0.0.1";
  const salt =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "brewpath-waitlist";
  return crypto.createHash("sha256").update(`${salt}:${rawIp}`).digest("hex");
}

function checkFallbackWaitlistRateLimit(ipHash: string): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const existing = fallbackRateBuckets.get(ipHash);

  if (!existing || now - existing.windowStart >= WAITLIST_WINDOW_MS) {
    fallbackRateBuckets.set(ipHash, { count: 1, windowStart: now });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (existing.count >= WAITLIST_MAX_REQUESTS) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((existing.windowStart + WAITLIST_WINDOW_MS - now) / 1000),
    );
    return { allowed: false, retryAfterSeconds };
  }

  existing.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

/**
 * Rate-limited Tasting Club waitlist signup endpoint (max 5 requests / 15 min per IP hash).
 */
export async function POST(request: Request) {
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const declaredLength = Number.parseInt(contentLengthHeader, 10);
    if (!Number.isNaN(declaredLength) && declaredLength > MAX_BODY_BYTES) {
      return NextResponse.json(
        { ok: false, message: "Request body exceeds 4 KB limit." },
        { status: 413 },
      );
    }
  }

  let bodyBuffer: ArrayBuffer;
  try {
    bodyBuffer = await request.arrayBuffer();
  } catch {
    return NextResponse.json(
      { ok: false, message: "Unable to read request body." },
      { status: 400 },
    );
  }

  if (bodyBuffer.byteLength > MAX_BODY_BYTES) {
    return NextResponse.json(
      { ok: false, message: "Request body exceeds 4 KB limit." },
      { status: 413 },
    );
  }

  let rawJson: unknown;
  try {
    const rawText = new TextDecoder("utf-8", { fatal: true }).decode(bodyBuffer);
    rawJson = JSON.parse(rawText);
  } catch {
    return NextResponse.json(
      { ok: false, message: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  const parsed = waitlistApiSchema.safeParse(rawJson);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        message:
          parsed.error.issues[0]?.message ?? "Invalid waitlist signup payload.",
      },
      { status: 400 },
    );
  }

  const ipHash = computeIpHash(request);
  const supabase = await createClient();

  const { data: rpcData, error: rpcError } = await supabase.rpc(
    "submit_waitlist_entry",
    {
      p_name: parsed.data.name,
      p_email: parsed.data.email,
      p_mood: parsed.data.mood ?? null,
      p_ip_hash: ipHash,
    },
  );

  if (!rpcError && rpcData && typeof rpcData === "object") {
    const payload = rpcData as {
      ok?: boolean;
      rateLimited?: boolean;
      alreadySubscribed?: boolean;
      retryAfterSeconds?: number;
    };

    if (payload.rateLimited) {
      const retryAfter = Number(payload.retryAfterSeconds ?? 900);
      return NextResponse.json(
        {
          ok: false,
          message:
            "Too many signup attempts. Please wait 15 minutes before trying again.",
        },
        {
          status: 429,
          headers: { "Retry-After": String(retryAfter) },
        },
      );
    }

    if (payload.alreadySubscribed) {
      return NextResponse.json({
        ok: true,
        alreadySubscribed: true,
        message: "You're already on the list!",
      });
    }

    return NextResponse.json({
      ok: true,
      message: "Welcome to the Tasting Club! You're on the list.",
    });
  }

  // Graceful fallback when migration 007 has not been applied in Supabase SQL Editor yet
  if (rpcError && rpcError.code === "PGRST202") {
    const fallbackRate = checkFallbackWaitlistRateLimit(ipHash);
    if (!fallbackRate.allowed) {
      return NextResponse.json(
        {
          ok: false,
          message:
            "Too many signup attempts. Please wait 15 minutes before trying again.",
        },
        {
          status: 429,
          headers: { "Retry-After": String(fallbackRate.retryAfterSeconds) },
        },
      );
    }

    const { error: insertError } = await supabase.from("waitlist").insert({
      name: parsed.data.name.trim(),
      email: parsed.data.email.trim().toLowerCase(),
      mood: parsed.data.mood ?? null,
    });

    if (insertError) {
      if (insertError.code === "23505") {
        return NextResponse.json({
          ok: true,
          alreadySubscribed: true,
          message: "You're already on the list!",
        });
      }

      return NextResponse.json(
        {
          ok: false,
          message:
            "Unable to join the waitlist right now. Please try again shortly.",
        },
        { status: 500 },
      );
    }

    return NextResponse.json({
      ok: true,
      message: "Welcome to the Tasting Club! You're on the list.",
    });
  }

  return NextResponse.json(
    {
      ok: false,
      message:
        "Unable to join the waitlist right now. Please try again shortly.",
    },
    { status: 500 },
  );
}
