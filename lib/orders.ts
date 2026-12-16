import {
  getCoffeeBasePriceInr,
  type CoffeeCategory,
  type CoffeeEntry,
} from "@/data/coffees";
import { createClient } from "@/lib/supabase/client";

export const LARGE_SIZE_SURCHARGE_INR = 40;
export const PLANT_MILK_SURCHARGE_INR = 50;

export const ORDER_SIZES = [
  { id: "Regular", label: "Regular", delta: 0 },
  { id: "Large", label: "Large", delta: LARGE_SIZE_SURCHARGE_INR },
] as const;

export const ORDER_MILKS = ["Whole", "Oat", "Almond", "Soy", "None"] as const;
export const ORDER_SWEETNESS = ["0%", "50%", "100%"] as const;
export const ORDER_TEMPERATURES = ["Hot", "Iced"] as const;

export type OrderSize = (typeof ORDER_SIZES)[number]["id"];
export type OrderMilk = (typeof ORDER_MILKS)[number];
export type OrderSweetness = (typeof ORDER_SWEETNESS)[number];
export type OrderTemperature = (typeof ORDER_TEMPERATURES)[number];

export interface OrderItemInput {
  slug: string;
  quantity: number;
  size: OrderSize;
  milk: OrderMilk;
  sweetness: OrderSweetness;
  serveTemperature: OrderTemperature;
  baristaNote?: string;
}

export interface ServerOrderLineItem {
  slug: string;
  category: CoffeeCategory;
  quantity: number;
  size: OrderSize;
  milk: OrderMilk;
  sweetness: OrderSweetness;
  temperature: OrderTemperature;
  baristaNote: string;
  unitPrice: number;
  lineTotal: number;
}

export interface SupabaseMockOrder {
  id: string;
  order_code: string;
  items: ServerOrderLineItem[];
  total_amount: number;
  status: string;
  created_at: string;
}

export function getDefaultTemperature(coffee: CoffeeEntry): OrderTemperature {
  return coffee.temperature === "cold" ? "Iced" : "Hot";
}

export function getDefaultMilk(coffee: CoffeeEntry): OrderMilk {
  if (coffee.allergens.includes("dairy")) return "Whole";
  return "None";
}

export function getPlantMilkSurchargeInr(milk: OrderMilk): number {
  return milk === "Oat" || milk === "Almond" || milk === "Soy"
    ? PLANT_MILK_SURCHARGE_INR
    : 0;
}

/**
 * Formats an Indian Rupee amount cleanly (e.g. `₹140`, `₹1,120`, or `₹4.50` for fractional legacy values).
 */
export function formatInr(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const isWhole = Math.abs(safe - Math.round(safe)) < 0.005;
  const formatted = isWhole
    ? Math.round(safe).toLocaleString("en-IN")
    : safe.toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
  return `₹${formatted}`;
}

/**
 * Client-side estimate ONLY for live UI preview before checkout.
 * Authoritative order pricing is always computed server-side inside `place_mock_order`.
 */
export function calculateMockPrice(
  slug: string,
  size: OrderSize,
  milk: OrderMilk,
) {
  const base = getCoffeeBasePriceInr(slug);
  const sizeAdd = size === "Large" ? LARGE_SIZE_SURCHARGE_INR : 0;
  const milkAdd = getPlantMilkSurchargeInr(milk);
  const total = Math.round(base + sizeAdd + milkAdd);
  return { base, sizeAdd, milkAdd, total };
}

export function estimatePrepTime(category: CoffeeCategory): string {
  if (category === "alcoholic") return "5–7 mins";
  if (category === "cold") return "3–4 mins";
  return "4–5 mins";
}

function normalizeServerItems(raw: unknown): ServerOrderLineItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((entry): ServerOrderLineItem | null => {
      if (!entry || typeof entry !== "object") return null;
      const item = entry as Record<string, unknown>;
      const slug = typeof item.slug === "string" ? item.slug : "";
      if (!slug) return null;
      const category: CoffeeCategory =
        item.category === "cold" || item.category === "alcoholic"
          ? item.category
          : "hot";
      const quantity =
        typeof item.quantity === "number" && item.quantity > 0
          ? item.quantity
          : 1;
      return {
        slug,
        category,
        quantity,
        size: item.size === "Large" ? "Large" : "Regular",
        milk: ORDER_MILKS.includes(item.milk as OrderMilk)
          ? (item.milk as OrderMilk)
          : "None",
        sweetness: ORDER_SWEETNESS.includes(item.sweetness as OrderSweetness)
          ? (item.sweetness as OrderSweetness)
          : "100%",
        temperature: item.temperature === "Iced" ? "Iced" : "Hot",
        baristaNote:
          typeof item.baristaNote === "string" ? item.baristaNote : "",
        unitPrice: Number(item.unitPrice ?? 0),
        lineTotal: Number(item.lineTotal ?? 0),
      };
    })
    .filter((item): item is ServerOrderLineItem => item !== null);
}

export function normalizeMockOrderRow(row: Record<string, unknown>): SupabaseMockOrder {
  return {
    id: String(row.id ?? ""),
    order_code: String(row.order_code ?? ""),
    items: normalizeServerItems(row.items),
    total_amount: Number(row.total_amount ?? 0),
    status: String(row.status ?? "placed"),
    created_at: String(row.created_at ?? new Date().toISOString()),
  };
}

/**
 * Places an idempotent, server-priced order via `place_mock_order` RPC.
 * Never transmits client-side prices; Postgres computes `total_amount` from catalog & modifiers.
 */
export async function placeSupabaseOrder(
  idempotencyKey: string,
  items: OrderItemInput[],
): Promise<{
  data: SupabaseMockOrder | null;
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
      error: "Please sign in to place your order.",
      unauthenticated: true,
    };
  }

  const sanitizedItems = items.map((item) => ({
    slug: item.slug,
    quantity: item.quantity,
    size: item.size,
    milk: item.milk,
    sweetness: item.sweetness,
    serveTemperature: item.serveTemperature,
    baristaNote: item.baristaNote?.trim() ?? "",
  }));

  const { data, error } = await supabase.rpc("place_mock_order", {
    p_idempotency_key: idempotencyKey,
    p_items: sanitizedItems,
  });

  if (error || !data) {
    return {
      data: null,
      error: error?.message || "Unable to place order right now. Please try again.",
    };
  }

  return {
    data: normalizeMockOrderRow(data as Record<string, unknown>),
    error: null,
  };
}

/**
 * Loads the authenticated user's server-validated orders ordered newest first.
 */
export async function fetchSupabaseOrders(): Promise<{
  data: SupabaseMockOrder[];
  error: string | null;
}> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { data: [], error: null };
  }

  const { data, error } = await supabase
    .from("mock_orders")
    .select("id, order_code, items, total_amount, status, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    return {
      data: [],
      error: "Unable to load your order history right now.",
    };
  }

  return {
    data: (data ?? []).map((row) =>
      normalizeMockOrderRow(row as Record<string, unknown>),
    ),
    error: null,
  };
}
