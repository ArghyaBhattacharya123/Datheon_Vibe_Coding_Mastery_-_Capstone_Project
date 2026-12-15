import { z } from "zod";
import { createClient } from "@/lib/supabase/client";

export interface AdminCounts {
  users: number;
  mock_orders: number;
  brew_entries: number;
  recommendations: number;
  waitlist: number;
  ai_usage: number;
  barista_rate_limits: number;
}

export interface AdminUserRecord {
  id: string;
  email: string;
  name: string;
  created_at: string;
  last_sign_in_at: string | null;
  email_confirmed_at: string | null;
  is_admin: boolean;
}

export interface AdminOrderRecord {
  id: string;
  order_code: string;
  user_id: string;
  user_email: string;
  items: unknown[];
  total_amount: number;
  status: string;
  created_at: string;
}

export interface AdminBrewEntryRecord {
  id: string;
  user_id: string;
  user_email: string;
  drink_slug: string;
  drink_name: string;
  rating: number | null;
  notes: string;
  created_at: string;
}

export interface AdminRecommendationRecord {
  id: string;
  user_id: string | null;
  user_email: string;
  mood: string;
  recommended_slug: string;
  source: "gemini" | "rules";
  created_at: string;
}

export interface AdminWaitlistRecord {
  id: string;
  name: string;
  email: string;
  mood: string;
  created_at: string;
}

export interface AdminDashboardData {
  counts: AdminCounts;
  users: AdminUserRecord[];
  orders: AdminOrderRecord[];
  brew_entries: AdminBrewEntryRecord[];
  recommendations: AdminRecommendationRecord[];
  waitlist: AdminWaitlistRecord[];
}

export const ADMIN_CLEANUP_TABLES = [
  "mock_orders",
  "brew_entries",
  "recommendations",
  "waitlist",
] as const;

export const ADMIN_CLEANUP_SCOPES = [
  "mock_orders",
  "brew_entries",
  "recommendations",
  "waitlist",
  "all_history",
] as const;

export type AdminCleanupScope = (typeof ADMIN_CLEANUP_SCOPES)[number];

export const adminCleanupSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("delete_record"),
    table: z.enum(ADMIN_CLEANUP_TABLES),
    id: z.string().uuid("Invalid record identifier."),
  }),
  z.object({
    action: z.literal("clear_history"),
    scope: z.enum(ADMIN_CLEANUP_SCOPES),
    olderThanDays: z.number().int().min(0).max(3650).default(0),
  }),
]);

export const adminDeleteSelfSchema = z.object({
  confirmation: z
    .string()
    .trim()
    .refine((val) => val === "DELETE ADMIN", {
      message: 'Please type "DELETE ADMIN" to confirm permanent removal.',
    }),
});

export const adminUuidSchema = z.string().uuid("Invalid user identifier.");

/**
 * Checks via Supabase RPC whether the single-admin slot is unclaimed.
 */
export async function fetchIsAdminSlotAvailable(): Promise<boolean> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase.rpc("is_admin_slot_available");
    if (error) return false;
    return data === true;
  } catch {
    return false;
  }
}

/**
 * Checks via Supabase RPC whether the currently authenticated user holds the admin slot.
 */
export async function fetchIsCurrentUserAdmin(): Promise<boolean> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase.rpc("check_is_current_admin");
    if (error) return false;
    return data === true;
  } catch {
    return false;
  }
}

/**
 * If the signed-in user opted into `requested_admin: true` during email-verified sign-up,
 * attempts to atomically claim the single-admin slot, clears the pending metadata flag,
 * and returns whether the current user is the active admin.
 */
export async function resolveAdminStatusOnClient(): Promise<boolean> {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return false;

    if (user.user_metadata?.requested_admin === true) {
      await supabase.rpc("claim_admin_role");
      await supabase.auth.updateUser({ data: { requested_admin: false } });
    }

    const { data: isAdmin, error } = await supabase.rpc(
      "check_is_current_admin",
    );
    if (error) return false;
    return isAdmin === true;
  } catch {
    return false;
  }
}
