import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  baristaLayeredRequestSchema,
  getPrivacySafeErrorType,
  runBaristaPipeline,
  type BaristaLayerName,
} from "@/lib/barista/pipeline";
import { createClient } from "@/lib/supabase/server";

const MAX_BODY_BYTES = 4096;

function computeIpHash(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");
  const rawIp =
    forwarded?.split(",")[0]?.trim() || realIp?.trim() || "127.0.0.1";
  const salt =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "brewpath-barista";
  return crypto.createHash("sha256").update(`${salt}:${rawIp}`).digest("hex");
}

function logPrivacySafeTelemetry(info: {
  requestId: string;
  layer: BaristaLayerName;
  tokens?: {
    promptTokens?: number;
    candidatesTokens?: number;
    totalTokens?: number;
  };
}) {
  console.info(
    "[barista]",
    JSON.stringify({
      route: "/api/barista",
      requestId: info.requestId,
      layer: info.layer,
      tokens: info.tokens ?? null,
    }),
  );
}

/**
 * 6-Layer Hospitality AI Barista Route Handler.
 * Layer 0: 4 KB payload cap + strict Zod schema (no client roles/prices) + Postgres rate limit.
 * Layers 1–4: Short-circuits cleanly before calling Gemini as a last resort.
 * Layer 5: Logs only route, requestId, layer, token counts & error types (never messages/emails/keys).
 */
export async function POST(request: Request) {
  const requestId = crypto.randomUUID();

  // Layer 0A: Enforce 4 KB body size cap
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const declaredLength = Number.parseInt(contentLengthHeader, 10);
    if (!Number.isNaN(declaredLength) && declaredLength > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: "Request body exceeds 4 KB limit." },
        { status: 413 },
      );
    }
  }

  let bodyBuffer: ArrayBuffer;
  try {
    bodyBuffer = await request.arrayBuffer();
  } catch {
    return NextResponse.json(
      { error: "Unable to read request body." },
      { status: 400 },
    );
  }

  if (bodyBuffer.byteLength > MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: "Request body exceeds 4 KB limit." },
      { status: 413 },
    );
  }

  let rawJson: unknown;
  try {
    const rawText = new TextDecoder("utf-8", { fatal: true }).decode(bodyBuffer);
    rawJson = JSON.parse(rawText);
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  // Layer 0B: Strict Zod schema validation (rejects unknown keys & forged history roles)
  const parsed = baristaLayeredRequestSchema.safeParse(rawJson);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Invalid barista request payload.",
      },
      { status: 400 },
    );
  }

  const supabase = await createClient();

  // Layer 0C: Postgres-backed rate limit per IP hash & authenticated user
  try {
    const ipHash = computeIpHash(request);
    const { data: rateData, error: rateError } = await supabase.rpc(
      "check_barista_rate_limit",
      { p_ip_hash: ipHash },
    );

    if (rateError) {
      console.error(
        "[barista]",
        JSON.stringify({
          route: "/api/barista",
          requestId,
          layer: "L0_RATE_LIMIT",
          errorType: rateError.code ?? "RpcError",
        }),
      );
    } else if (
      rateData &&
      typeof rateData === "object" &&
      (rateData as { allowed?: unknown }).allowed === false
    ) {
      const retryAfter = Number(
        (rateData as { retryAfterSeconds?: unknown }).retryAfterSeconds ?? 60,
      );
      return NextResponse.json(
        {
          error:
            "Our espresso bar is busy right now! Please wait a few seconds before sending another message.",
        },
        {
          status: 429,
          headers: { "Retry-After": String(retryAfter) },
        },
      );
    }
  } catch (err) {
    console.error(
      "[barista]",
      JSON.stringify({
        route: "/api/barista",
        requestId,
        layer: "L0_RATE_LIMIT",
        errorType: getPrivacySafeErrorType(err),
      }),
    );
  }

  // Check Supabase user session (without passing PII to Gemini)
  let authenticatedUserId: string | null = null;
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    authenticatedUserId = user?.id ?? null;
  } catch (err) {
    console.error(
      "[barista]",
      JSON.stringify({
        route: "/api/barista",
        requestId,
        layer: "L0_AUTH",
        errorType: getPrivacySafeErrorType(err),
      }),
    );
  }

  // Layers 1-4 Execution
  const result = await runBaristaPipeline(parsed.data, {
    isSignedIn: Boolean(authenticatedUserId),
    geminiApiKey: process.env.GEMINI_API_KEY,
    geminiModel: process.env.GEMINI_MODEL || "gemini-2.5-flash",
    consumeQuota: async () => {
      const { data: quotaData, error: quotaError } =
        await supabase.rpc("consume_ai_quota");
      if (quotaError) {
        throw quotaError;
      }
      const allowed = Boolean(
        quotaData &&
          typeof quotaData === "object" &&
          (quotaData as { allowed?: unknown }).allowed === true,
      );
      const rem =
        quotaData && typeof quotaData === "object"
          ? (quotaData as { remaining?: unknown }).remaining
          : null;
      return {
        allowed,
        remaining: typeof rem === "number" ? rem : allowed ? null : 0,
      };
    },
    onAiError: (layer, errorType) => {
      console.error(
        "[barista]",
        JSON.stringify({
          route: "/api/barista",
          requestId,
          layer,
          errorType,
        }),
      );
    },
  });

  // Layer 5 Privacy-Safe Request Telemetry (never logs message, email, or keys)
  logPrivacySafeTelemetry({
    requestId,
    layer: result.layer,
    tokens: result.usageMetadata,
  });

  // Persist recommendation row cleanly when authenticated and a drink was matched
  if (authenticatedUserId && result.recommendedSlugs.length > 0) {
    try {
      await supabase.from("recommendations").insert({
        mood: result.layer,
        preferences: {
          excludeAllergens: parsed.data.excludeAllergens,
          includeAlcohol: parsed.data.includeAlcohol,
          confirmedLegalAge: parsed.data.confirmedLegalAge,
        },
        recommended_slug: result.recommendedSlugs[0],
        source: result.source,
      });
    } catch (err) {
      console.error(
        "[barista]",
        JSON.stringify({
          route: "/api/barista",
          requestId,
          layer: result.layer,
          errorType: getPrivacySafeErrorType(err),
        }),
      );
    }
  }

  return NextResponse.json({
    reply: result.reply,
    followUp: result.followUp ?? null,
    layer: result.layer,
    source: result.source,
    recommendedSlugs: result.recommendedSlugs,
    proposedCartActions: result.proposedCartActions,
    safeCount: result.safeCount,
    remainingQuota: result.remainingQuota,
    statusNote: result.statusNote,
  });
}
