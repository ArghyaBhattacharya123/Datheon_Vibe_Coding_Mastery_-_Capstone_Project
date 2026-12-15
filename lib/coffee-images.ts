import type { CoffeeCategory } from "@/data/coffees";

/**
 * Slugs with transparent PNG illustrations currently present in
 * `public/images/coffees/`. Covers 100% of all 111 catalog drinks plus 3 category defaults.
 */
export const AVAILABLE_COFFEE_IMAGES = new Set<string>([
  "aeropress",
  "affogato",
  "amaretto-coffee",
  "americano",
  "arabic-qahwa",
  "b-52",
  "baileys-coffee",
  "barraquito",
  "bicerin",
  "black-russian",
  "breve",
  "bushwacker",
  "ca-phe-sua-nong",
  "cafe-au-lait",
  "cafe-bombon",
  "cafe-brulot",
  "cafe-com-cheirinho",
  "cafe-con-leche",
  "cafe-de-olla",
  "cafe-maria-theresia",
  "cafe-royale",
  "cafe-touba",
  "caffe-corretto",
  "caffe-latte",
  "caffe-mocha",
  "caffe-shakerato",
  "canadiano",
  "cappuccino",
  "carajillo",
  "coffee-milk",
  "coffee-negroni",
  "coffee-smoothie",
  "cold-brew",
  "cold-brew-latte",
  "cold-brew-old-fashioned",
  "cortado",
  "dalgona-coffee",
  "default-alcoholic",
  "default-cold",
  "default-hot",
  "dirty-chai",
  "doppio",
  "double-double",
  "eiskaffee",
  "espresso",
  "espresso-con-panna",
  "espresso-macchiato",
  "espresso-margarita",
  "espresso-martini",
  "espresso-romano",
  "espresso-tonic",
  "fiaker",
  "filter-drip-coffee",
  "flash-brew",
  "flat-white",
  "freddo-cappuccino",
  "freddo-espresso",
  "french-press",
  "gibraltar",
  "greek-frappe",
  "highland-gaelic-coffee",
  "ice-blended-coffee",
  "iced-americano",
  "iced-cappuccino",
  "iced-carajillo",
  "iced-coffee",
  "iced-flat-white",
  "iced-latte",
  "iced-long-black",
  "iced-macchiato",
  "iced-mocha",
  "iced-romano",
  "indian-filter-coffee",
  "irish-coffee",
  "kaffeost",
  "kafi-luz",
  "kaisermelange",
  "kentucky-coffee",
  "keoke-coffee",
  "kopi-alpukat",
  "kopi-gu-you",
  "kopi-tarik",
  "kopi-tubruk",
  "kyoto-style-cold-brew",
  "latte-macchiato",
  "long-black",
  "lungo",
  "marocchino",
  "mazagran",
  "mexican-coffee",
  "mind-eraser",
  "moka-pot-coffee",
  "mudslide",
  "nitro-cold-brew",
  "nutty-irishman",
  "pharisaer",
  "piccolo-latte",
  "pour-over",
  "red-eye",
  "revolver",
  "ristretto",
  "rudesheimer-kaffee",
  "sicilian",
  "siphon-coffee",
  "spanish-coffee-flamed",
  "spanish-iced-latte",
  "turkish-coffee",
  "vienna-coffee",
  "vietnamese-egg-coffee",
  "vietnamese-iced-coffee",
  "wet-dry-cappuccino",
  "white-mocha",
  "white-russian",
  "yazdi-coffee",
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

const preloadedImagePromises = new Map<string, Promise<void>>();
const retainedPreloadImages = new Map<string, HTMLImageElement>();

/**
 * Eagerly preloads and decodes an image once per session so animations
 * and spread transitions never pause waiting on cold image decoding.
 */
export function preloadAndDecodeImage(
  src: string,
  options?: { highPriority?: boolean },
): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.resolve();
  }

  const existing = preloadedImagePromises.get(src);
  if (existing) {
    return existing;
  }

  const promise = new Promise<void>((resolve) => {
    const img = new window.Image();
    img.decoding = "async";
    retainedPreloadImages.set(src, img);

    if (options?.highPriority) {
      try {
        (img as HTMLImageElement & { fetchPriority?: string }).fetchPriority =
          "high";
      } catch {
        // Ignore browsers without fetchPriority property
      }
    }

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };

    img.onload = () => {
      if (typeof img.decode === "function") {
        img.decode().catch(() => {}).finally(finish);
      } else {
        finish();
      }
    };
    img.onerror = finish;
    img.src = src;

    if (img.complete) {
      if (typeof img.decode === "function") {
        img.decode().catch(() => {}).finally(finish);
      } else {
        finish();
      }
    }
  });

  preloadedImagePromises.set(src, promise);
  return promise;
}
