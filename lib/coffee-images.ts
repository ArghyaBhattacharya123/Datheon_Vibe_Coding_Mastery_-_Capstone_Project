import type { CoffeeCategory } from "@/data/coffees";

/**
 * Slugs with transparent PNG illustrations currently present in
 * `public/images/coffees/`. Keep updated as new batches are generated.
 */
export const AVAILABLE_COFFEE_IMAGES = new Set<string>([
  "default-hot",
  "default-cold",
  "default-alcoholic",
  "cortado",
  "vietnamese-egg-coffee",
  "affogato",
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
