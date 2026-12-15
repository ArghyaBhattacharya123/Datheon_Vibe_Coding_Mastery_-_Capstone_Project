import { useSyncExternalStore } from "react";
import type { CoffeeCategory, CoffeeTemperature } from "@/data/coffees";
import type {
  OrderSize,
  OrderSweetness,
  OrderTemperature,
} from "@/lib/orders";

export const CART_STORAGE_KEY = "brewpath_cart";
export const CART_UPDATED_EVENT = "brewpath-cart-updated";

export const CART_MILKS = ["Whole", "Oat", "Almond", "Soy", "None"] as const;
export type CartMilk = (typeof CART_MILKS)[number];

export interface CartItem {
  id: string;
  slug: string;
  name: string;
  category: CoffeeCategory;
  temperature: CoffeeTemperature;
  quantity: number;
  size: OrderSize;
  milk: CartMilk;
  sweetness: OrderSweetness;
  serveTemperature: OrderTemperature;
  baristaNote: string;
}

const BASE_PRICE_BY_CATEGORY: Record<CoffeeCategory, number> = {
  hot: 4.5,
  cold: 5.0,
  alcoholic: 11.5,
};

export function getDefaultCartMilk(category: CoffeeCategory, milkLabel?: string): CartMilk {
  if (category === "alcoholic") return "None";
  if (!milkLabel || milkLabel === "None") return "None";
  return "Whole";
}

export function calculateCartItemUnitPrice(item: CartItem): number {
  const base = BASE_PRICE_BY_CATEGORY[item.category];
  const sizeAdd = item.size === "Large" ? 0.75 : 0;
  const milkAdd =
    item.milk === "Oat" || item.milk === "Almond" || item.milk === "Soy"
      ? 0.65
      : 0;
  return Number((base + sizeAdd + milkAdd).toFixed(2));
}

const EMPTY_CART: CartItem[] = [];
let cachedRaw: string | null | undefined;
let cachedItems: CartItem[] = EMPTY_CART;

function normalizeCartItem(raw: Partial<CartItem>): CartItem | null {
  if (typeof raw.slug !== "string" || typeof raw.name !== "string") return null;
  const category: CoffeeCategory =
    raw.category === "cold" || raw.category === "alcoholic" ? raw.category : "hot";
  const temperature: CoffeeTemperature =
    raw.temperature === "cold" ? "cold" : "hot";
  const quantity =
    typeof raw.quantity === "number" && raw.quantity > 0
      ? Math.floor(raw.quantity)
      : 1;

  return {
    id: typeof raw.id === "string" && raw.id ? raw.id : raw.slug,
    slug: raw.slug,
    name: raw.name,
    category,
    temperature,
    quantity,
    size: raw.size === "Large" ? "Large" : "Regular",
    milk: CART_MILKS.includes(raw.milk as CartMilk)
      ? (raw.milk as CartMilk)
      : getDefaultCartMilk(category),
    sweetness:
      raw.sweetness === "0%" || raw.sweetness === "50%" || raw.sweetness === "100%"
        ? raw.sweetness
        : "100%",
    serveTemperature:
      raw.serveTemperature === "Iced" || raw.serveTemperature === "Hot"
        ? raw.serveTemperature
        : temperature === "cold"
          ? "Iced"
          : "Hot",
    baristaNote: typeof raw.baristaNote === "string" ? raw.baristaNote : "",
  };
}

export function getCartItems(): CartItem[] {
  if (typeof window === "undefined") return EMPTY_CART;
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (raw === cachedRaw) return cachedItems;
    cachedRaw = raw;
    if (!raw) {
      cachedItems = EMPTY_CART;
      return EMPTY_CART;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      cachedItems = EMPTY_CART;
      return EMPTY_CART;
    }
    cachedItems = parsed
      .map((entry) => normalizeCartItem(entry as Partial<CartItem>))
      .filter((entry): entry is CartItem => entry !== null);
    return cachedItems;
  } catch {
    cachedRaw = null;
    cachedItems = EMPTY_CART;
    return EMPTY_CART;
  }
}

function writeCartItems(next: CartItem[]): CartItem[] {
  if (typeof window !== "undefined") {
    try {
      const raw = JSON.stringify(next);
      window.localStorage.setItem(CART_STORAGE_KEY, raw);
      cachedRaw = raw;
      cachedItems = next;
      window.dispatchEvent(new Event(CART_UPDATED_EVENT));
    } catch {
      // Ignore storage write errors
    }
  }
  return next;
}

export function addToCart(
  drink: {
    slug: string;
    name: string;
    category: CoffeeCategory;
    temperature: CoffeeTemperature;
    milkLabel?: string;
    quantity?: number;
    size?: OrderSize;
    milk?: CartMilk;
    sweetness?: OrderSweetness;
    serveTemperature?: OrderTemperature;
    baristaNote?: string;
  },
): CartItem[] {
  const qtyToAdd =
    typeof drink.quantity === "number" && drink.quantity > 0
      ? Math.floor(drink.quantity)
      : 1;
  const existing = getCartItems();
  const index = existing.findIndex((item) => item.slug === drink.slug);

  const next =
    index >= 0
      ? existing.map((item, idx) =>
          idx === index ? { ...item, quantity: item.quantity + qtyToAdd } : item,
        )
      : [
          ...existing,
          {
            id: drink.slug,
            slug: drink.slug,
            name: drink.name,
            category: drink.category,
            temperature: drink.temperature,
            quantity: qtyToAdd,
            size: drink.size ?? "Regular",
            milk: drink.milk ?? getDefaultCartMilk(drink.category, drink.milkLabel),
            sweetness: drink.sweetness ?? "100%",
            serveTemperature:
              drink.serveTemperature ??
              (drink.temperature === "cold" ? "Iced" : "Hot"),
            baristaNote: drink.baristaNote ?? "",
          },
        ];

  return writeCartItems(next);
}

export function decrementCartItem(slugOrId: string): CartItem[] {
  const existing = getCartItems();
  const next: CartItem[] = [];
  for (const item of existing) {
    if (item.slug === slugOrId || item.id === slugOrId) {
      if (item.quantity > 1) {
        next.push({ ...item, quantity: item.quantity - 1 });
      }
    } else {
      next.push(item);
    }
  }
  return writeCartItems(next);
}

export function removeFromCart(slugOrId: string): CartItem[] {
  const existing = getCartItems();
  return writeCartItems(
    existing.filter((item) => item.slug !== slugOrId && item.id !== slugOrId),
  );
}

export function updateCartItemCustomization(
  slugOrId: string,
  patch: Partial<
    Pick<CartItem, "size" | "milk" | "sweetness" | "serveTemperature" | "baristaNote">
  >,
): CartItem[] {
  const existing = getCartItems();
  const next = existing.map((item) =>
    item.slug === slugOrId || item.id === slugOrId ? { ...item, ...patch } : item,
  );
  return writeCartItems(next);
}

export function clearCart(): CartItem[] {
  return writeCartItems([]);
}

function subscribeCart(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(CART_UPDATED_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CART_UPDATED_EVENT, callback);
  };
}

export function useCart(): CartItem[] {
  return useSyncExternalStore(subscribeCart, getCartItems, () => EMPTY_CART);
}

export function getCartTotalCount(items: readonly CartItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}
