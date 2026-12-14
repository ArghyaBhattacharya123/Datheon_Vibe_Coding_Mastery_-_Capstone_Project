import type { CoffeeCategory } from "@/data/coffees";

/**
 * Slugs with transparent PNG illustrations currently present in
 * `public/images/coffees/`. Keep updated as new batches are generated.
 */
export const AVAILABLE_COFFEE_IMAGES = new Set<string>([
  // Category defaults
  "default-hot",
  "default-cold",
  "default-alcoholic",

  // Batch 1 single highlights
  "cortado",
  "vietnamese-egg-coffee",
  "affogato",

  // Batch 1 of 3 — Hot & Warm (36)
  "espresso",
  "doppio",
  "ristretto",
  "lungo",
  "americano",
  "long-black",
  "filter-drip-coffee",
  "pour-over",
  "french-press",
  "moka-pot-coffee",
  "aeropress",
  "siphon-coffee",
  "red-eye",
  "espresso-romano",
  "canadiano",
  "espresso-macchiato",
  "piccolo-latte",
  "flat-white",
  "cappuccino",
  "wet-dry-cappuccino",
  "caffe-latte",
  "latte-macchiato",
  "gibraltar",
  "breve",
  "caffe-mocha",
  "white-mocha",
  "espresso-con-panna",
  "vienna-coffee",
  "marocchino",
  "bicerin",
  "dirty-chai",
  "turkish-coffee",
  "arabic-qahwa",
  "indian-filter-coffee",
  "cafe-au-lait",
  "cafe-con-leche",
]);

export function getCoffeeImageSrc(
  slug: string,
  category: CoffeeCategory,
): { src: string; initialStage: "slug" | "default" } {
  if (AVAILABLE_COFFEE_IMAGES.has(slug)) {
    return {
      src: `/images/coffees/${slug}.png`,
      initialStage: slug.startsWith("default-") ? "default" : "slug",
    };
  }

  return {
    src: `/images/coffees/default-${category}.png`,
    initialStage: "default",
  };
}
