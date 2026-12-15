import type { CoffeeCategory, CoffeeTemperature } from "@/data/coffees";

export const CART_STORAGE_KEY = "brewpath_cart";

export interface CartItem {
  slug: string;
  name: string;
  category: CoffeeCategory;
  temperature: CoffeeTemperature;
  quantity: number;
}

export function getCartItems(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
  } catch {
    return [];
  }
}

export function addToCart(
  drink: Omit<CartItem, "quantity">,
): CartItem[] {
  const existing = getCartItems();
  const index = existing.findIndex((item) => item.slug === drink.slug);

  const next =
    index >= 0
      ? existing.map((item, idx) =>
          idx === index ? { ...item, quantity: item.quantity + 1 } : item,
        )
      : [...existing, { ...drink, quantity: 1 }];

  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage write errors in private/restricted browsers
  }

  return next;
}
