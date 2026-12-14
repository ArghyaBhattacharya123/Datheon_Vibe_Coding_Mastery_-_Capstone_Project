import { useSyncExternalStore } from "react";
import type { CoffeeCategory, CoffeeEntry } from "@/data/coffees";

export const MOCK_ORDERS_STORAGE_KEY = "brewpath_mock_orders";
const ORDERS_EVENT = "brewpath-orders-change";

export const ORDER_SIZES = [
  { id: "Regular", label: "Regular", delta: 0 },
  { id: "Large", label: "Large", delta: 0.75 },
] as const;

export const ORDER_MILKS = ["Whole", "Oat", "Almond", "None"] as const;
export const ORDER_SWEETNESS = ["0%", "50%", "100%"] as const;
export const ORDER_TEMPERATURES = ["Hot", "Iced"] as const;

export type OrderSize = (typeof ORDER_SIZES)[number]["id"];
export type OrderMilk = (typeof ORDER_MILKS)[number];
export type OrderSweetness = (typeof ORDER_SWEETNESS)[number];
export type OrderTemperature = (typeof ORDER_TEMPERATURES)[number];

export interface MockOrder {
  orderId: string;
  drinkSlug: string;
  drinkName: string;
  category: CoffeeCategory;
  size: OrderSize;
  milk: OrderMilk;
  sweetness: OrderSweetness;
  temperature: OrderTemperature;
  baristaNote: string;
  totalPrice: number;
  prepTime: string;
  createdAt: string;
}

const BASE_PRICE_BY_CATEGORY: Record<CoffeeCategory, number> = {
  hot: 4.5,
  cold: 5.0,
  alcoholic: 11.5,
};

const ICED_ALCOHOLIC_SLUGS = new Set([
  "espresso-martini",
  "carajillo",
  "white-russian",
  "coffee-negroni",
]);

export function getDefaultTemperature(coffee: CoffeeEntry): OrderTemperature {
  if (coffee.category === "cold") return "Iced";
  if (coffee.category === "alcoholic" && ICED_ALCOHOLIC_SLUGS.has(coffee.slug)) {
    return "Iced";
  }
  return "Hot";
}

export function getDefaultMilk(coffee: CoffeeEntry): OrderMilk {
  if (coffee.allergens.includes("dairy")) return "Whole";
  return "None";
}

export function calculateMockPrice(
  category: CoffeeCategory,
  size: OrderSize,
  milk: OrderMilk,
) {
  const base = BASE_PRICE_BY_CATEGORY[category];
  const sizeAdd = size === "Large" ? 0.75 : 0;
  const milkAdd = milk === "Oat" || milk === "Almond" ? 0.65 : 0;
  const total = Number((base + sizeAdd + milkAdd).toFixed(2));
  return { base, sizeAdd, milkAdd, total };
}

export function estimatePrepTime(category: CoffeeCategory): string {
  if (category === "alcoholic") return "5–7 mins";
  if (category === "cold") return "3–4 mins";
  return "4–5 mins";
}

export function generateOrderId(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `BP-${num}`;
}

const EMPTY_ORDERS: MockOrder[] = [];
let cachedOrdersRaw: string | null | undefined;
let cachedOrders: MockOrder[] = EMPTY_ORDERS;

export function getMockOrders(): MockOrder[] {
  if (typeof window === "undefined") return EMPTY_ORDERS;
  try {
    const raw = window.localStorage.getItem(MOCK_ORDERS_STORAGE_KEY);
    if (raw === cachedOrdersRaw) return cachedOrders;
    cachedOrdersRaw = raw;
    if (!raw) {
      cachedOrders = EMPTY_ORDERS;
      return EMPTY_ORDERS;
    }
    const parsed = JSON.parse(raw);
    cachedOrders = Array.isArray(parsed) ? (parsed as MockOrder[]) : EMPTY_ORDERS;
    return cachedOrders;
  } catch {
    cachedOrdersRaw = null;
    cachedOrders = EMPTY_ORDERS;
    return EMPTY_ORDERS;
  }
}

export function saveMockOrder(order: MockOrder): MockOrder[] {
  const existing = getMockOrders();
  const next = [order, ...existing];
  if (typeof window !== "undefined") {
    const raw = JSON.stringify(next);
    window.localStorage.setItem(MOCK_ORDERS_STORAGE_KEY, raw);
    cachedOrdersRaw = raw;
    cachedOrders = next;
    window.dispatchEvent(new Event(ORDERS_EVENT));
  }
  return next;
}

function subscribeOrders(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(ORDERS_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(ORDERS_EVENT, callback);
  };
}

export function useMockOrders(): MockOrder[] {
  return useSyncExternalStore(
    subscribeOrders,
    getMockOrders,
    () => EMPTY_ORDERS,
  );
}
