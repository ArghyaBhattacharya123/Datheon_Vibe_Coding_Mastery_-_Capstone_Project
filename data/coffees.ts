export type CoffeeCategory = "hot" | "cold" | "alcoholic";

export type CaffeineLevel = "none" | "low" | "medium" | "high";

export type BitternessScore = 1 | 2 | 3 | 4 | 5;

export type CoffeeAllergen = "dairy" | "egg" | "nuts";

export interface CoffeeEntry {
  slug: string;
  name: string;
  category: CoffeeCategory;
  description: string;
  flavorNotes: readonly string[];
  roast: string;
  ratio: string;
  origin: string;
  caffeine: CaffeineLevel;
  bitterness: BitternessScore;
  allergens: readonly CoffeeAllergen[];
}

export interface CoffeeChapter {
  id: CoffeeCategory;
  label: string;
  shortLabel: string;
  description: string;
  badge?: string;
}

export const COFFEE_CHAPTERS: readonly CoffeeChapter[] = [
  {
    id: "hot",
    label: "Hot & Warm",
    shortLabel: "Hot",
    description:
      "Classic espresso, milk-softened pours, and warm café traditions.",
  },
  {
    id: "cold",
    label: "Cold & Iced",
    shortLabel: "Cold",
    description:
      "Chilled brews, sparkling coffee tonics, and sweet over-ice favorites.",
  },
  {
    id: "alcoholic",
    label: "Alcoholic",
    shortLabel: "18+",
    description:
      "Spirited coffee serves for evening sipping. Intended for adults of legal drinking age.",
    badge: "18+ / Legal drinking age",
  },
] as const;

export const COFFEES: readonly CoffeeEntry[] = [
  // Hot & Warm (6)
  {
    slug: "espresso",
    name: "Espresso",
    category: "hot",
    description:
      "Concentrated coffee brewed under high pressure with warm water, crowned by thick golden crema.",
    flavorNotes: ["Dark Cocoa", "Toasted Almond", "Caramel"],
    roast: "Medium-dark to dark",
    ratio: "~1:2 brew ratio (commonly 18g coffee to ~36g liquid)",
    origin: "Italy (modern high-pressure machines developed in Milan & Turin)",
    caffeine: "medium",
    bitterness: 4,
    allergens: [],
  },
  {
    slug: "americano",
    name: "Americano",
    category: "hot",
    description:
      "Fresh espresso lengthened with hot water for a lighter, cleaner cup without losing roasted depth.",
    flavorNotes: ["Roasted Nut", "Mild Cocoa", "Clean Finish"],
    roast: "Medium to medium-dark",
    ratio: "~1 part espresso to 2–4 parts hot water (varies by café)",
    origin: "Disputed (often linked to WWII Italy; documentary evidence is sparse)",
    caffeine: "medium",
    bitterness: 3,
    allergens: [],
  },
  {
    slug: "cortado",
    name: "Cortado",
    category: "hot",
    description:
      "Equal parts espresso and lightly steamed warm milk that softens sharpness without turning frothy.",
    flavorNotes: ["Velvety Milk", "Toasted Sugar", "Cocoa"],
    roast: "Medium to medium-dark",
    ratio: "1:1 espresso to lightly steamed milk",
    origin: "Spain",
    caffeine: "medium",
    bitterness: 2,
    allergens: ["dairy"],
  },
  {
    slug: "flat-white",
    name: "Flat White",
    category: "hot",
    description:
      "Double espresso folded under glossy, thin microfoam—richer coffee presence than a latte with a silky finish.",
    flavorNotes: ["Sweet Cream", "Milk Chocolate", "Caramel"],
    roast: "Medium",
    ratio: "~1:3 to 1:4 espresso to steamed microfoam milk (varies by café)",
    origin: "Disputed between Australia and New Zealand (1980s)",
    caffeine: "medium",
    bitterness: 2,
    allergens: ["dairy"],
  },
  {
    slug: "indian-filter-coffee",
    name: "Indian Filter Coffee (Kaapi)",
    category: "hot",
    description:
      "Slow-dripped South Indian decoction—often roasted with chicory—poured frothy with hot milk and sugar.",
    flavorNotes: ["Spiced Caramel", "Roasted Chicory", "Sweet Warm Milk"],
    roast: "Medium-dark to dark (often blended with chicory)",
    ratio: "Varies by household; commonly ~1:3 to 1:4 decoction to hot milk",
    origin: "South India",
    caffeine: "medium",
    bitterness: 3,
    allergens: ["dairy"],
  },
  {
    slug: "vietnamese-egg-coffee",
    name: "Vietnamese Egg Coffee",
    category: "hot",
    description:
      "Bold dark phin-brewed coffee topped with a thick, warm custard foam of whipped egg yolk and condensed milk.",
    flavorNotes: ["Warm Custard", "Dark Cocoa", "Condensed Milk"],
    roast: "Dark (traditionally Robusta)",
    ratio: "Varies by recipe; phin coffee base topped with whipped egg yolk & condensed milk",
    origin: "Hanoi, Vietnam (1940s)",
    caffeine: "high",
    bitterness: 2,
    allergens: ["egg", "dairy"],
  },

  // Cold & Iced (6)
  {
    slug: "cold-brew",
    name: "Cold Brew",
    category: "cold",
    description:
      "Coarse coffee steeped in cool water for 12–24 hours for a smooth, chocolatey, low-acidity pour over ice.",
    flavorNotes: ["Dark Chocolate", "Molasses", "Smooth Finish"],
    roast: "Medium to dark",
    ratio: "Concentrate steeped ~1:5 to 1:8, typically diluted ~1:1 with water or milk",
    origin: "Uncertain (cold-water immersion traditions appear in 17th-century Japan)",
    caffeine: "high",
    bitterness: 2,
    allergens: [],
  },
  {
    slug: "iced-latte",
    name: "Iced Latte",
    category: "cold",
    description:
      "Chilled milk poured over ice with fresh espresso—mild, creamy, and the easiest cold espresso drink to start with.",
    flavorNotes: ["Cold Milk", "Light Caramel", "Gentle Espresso"],
    roast: "Medium",
    ratio: "~1:4 to 1:6 espresso to cold milk over ice (varies by cup size)",
    origin: "Modern café adaptation of Italian caffè latte (exact origin unverified)",
    caffeine: "medium",
    bitterness: 1,
    allergens: ["dairy"],
  },
  {
    slug: "espresso-tonic",
    name: "Espresso Tonic",
    category: "cold",
    description:
      "Fresh espresso floated over chilled tonic water and ice for a sparkling, citrusy, bittersweet afternoon lift.",
    flavorNotes: ["Citrus Peel", "Botanical Quinine", "Crisp Espresso"],
    roast: "Light to medium",
    ratio: "~1:3 to 1:4 espresso to tonic water over ice",
    origin: "Sweden (credited to Koppi Roasters, Helsingborg, 2007)",
    caffeine: "medium",
    bitterness: 3,
    allergens: [],
  },
  {
    slug: "vietnamese-iced-coffee",
    name: "Vietnamese Iced Coffee",
    category: "cold",
    description:
      "Slow-dripped dark roast stirred into thick sweetened condensed milk and poured over cracked ice.",
    flavorNotes: ["Toffee", "Sweetened Milk", "Bold Roast"],
    roast: "Dark (traditionally Robusta)",
    ratio: "~2:1 to 3:1 phin coffee to sweetened condensed milk over ice (varies)",
    origin: "Vietnam",
    caffeine: "high",
    bitterness: 3,
    allergens: ["dairy"],
  },
  {
    slug: "affogato",
    name: "Affogato",
    category: "cold",
    description:
      "Cold vanilla gelato drowned in a hot shot of freshly pulled espresso—half coffee ritual, half dessert.",
    flavorNotes: ["Vanilla Gelato", "Hot Espresso", "Roasted Cocoa"],
    roast: "Medium-dark",
    ratio: "1–2 shots hot espresso over 1 scoop (~60–90g) gelato",
    origin: "Italy",
    caffeine: "low",
    bitterness: 2,
    allergens: ["dairy"],
  },
  {
    slug: "flash-brew",
    name: "Flash Brew",
    category: "cold",
    description:
      "Hot filter coffee brewed directly onto ice so bright fruity and floral aromatics stay crisp without tasting watered down.",
    flavorNotes: ["Stone Fruit", "Floral Aroma", "Tea-like Body"],
    roast: "Light to medium",
    ratio: "~1:15 to 1:16 total water-to-coffee, split roughly 60% hot water and 40% ice",
    origin: "Japan (popularized as Japanese-style iced coffee)",
    caffeine: "medium",
    bitterness: 2,
    allergens: [],
  },

  // Alcoholic (6 — 18+ / legal drinking age)
  {
    slug: "irish-coffee",
    name: "Irish Coffee",
    category: "alcoholic",
    description:
      "Hot brewed coffee stirred with Irish whiskey and brown sugar, sipped through a cool float of lightly whipped cream.",
    flavorNotes: ["Brown Sugar", "Warm Whiskey", "Cool Cream"],
    roast: "Medium",
    ratio: "Traditionally ~4 oz hot coffee, 1.5 oz Irish whiskey, sugar, and cream float",
    origin: "Foynes, Ireland (1940s)",
    caffeine: "medium",
    bitterness: 2,
    allergens: ["dairy"],
  },
  {
    slug: "espresso-martini",
    name: "Espresso Martini",
    category: "alcoholic",
    description:
      "Fresh espresso shaken hard with vodka and coffee liqueur until frothy crema forms—chilled, silky, and bittersweet.",
    flavorNotes: ["Roast Coffee", "Vanilla Liqueur", "Silky Foam"],
    roast: "Medium-dark",
    ratio: "Varies; commonly ~1–1.5 oz espresso, 1.5–2 oz vodka, 0.5–1 oz coffee liqueur",
    origin: "London, UK (1980s)",
    caffeine: "medium",
    bitterness: 3,
    allergens: [],
  },
  {
    slug: "carajillo",
    name: "Carajillo",
    category: "alcoholic",
    description:
      "Espresso shaken or poured over ice with vanilla-citrus liqueur (or brandy in Spanish tradition) for sweet spiced warmth.",
    flavorNotes: ["Sweet Vanilla", "Citrus Peel", "Warm Spice"],
    roast: "Medium-dark",
    ratio: "Commonly 1:1 to 1:1.5 espresso to Licor 43 over ice (varies by region)",
    origin: "Disputed (Spanish colonial-era roots vs. modern Mexican shaken serve)",
    caffeine: "medium",
    bitterness: 2,
    allergens: [],
  },
  {
    slug: "caffe-corretto",
    name: "Caffè Corretto",
    category: "alcoholic",
    description:
      "A single shot of hot espresso 'corrected' with a small splash of grappa, sambuca, or brandy after a meal.",
    flavorNotes: ["Anise or Grape Spirit", "Dark Roast", "Dry Warmth"],
    roast: "Medium-dark to dark",
    ratio: "1 shot espresso with a splash (~15–30 ml) of spirit",
    origin: "Italy",
    caffeine: "low",
    bitterness: 4,
    allergens: [],
  },
  {
    slug: "white-russian",
    name: "White Russian",
    category: "alcoholic",
    description:
      "Vodka and coffee liqueur over ice topped with heavy cream—smooth, dessert-like, and gentle on roast bitterness.",
    flavorNotes: ["Sweet Cream", "Coffee Liqueur", "Soft Vanilla"],
    roast: "Uses coffee liqueur rather than brewed espresso",
    ratio: "IBA classic ~5 parts vodka : 2 parts coffee liqueur : 3 parts cream (often varied)",
    origin: "Uncertain (mid-20th century, earliest print records in US newspapers)",
    caffeine: "low",
    bitterness: 1,
    allergens: ["dairy"],
  },
  {
    slug: "coffee-negroni",
    name: "Coffee Negroni",
    category: "alcoholic",
    description:
      "Gin, Campari, and sweet vermouth steeped or finished with roasted coffee for deep herbal, bitter-orange complexity.",
    flavorNotes: ["Bitter Orange", "Herbal Gentian", "Roasted Coffee"],
    roast: "Medium-dark",
    ratio: "1:1:1 gin, Campari, and sweet vermouth with coffee infusion or cold brew splash",
    origin: "Modern variation of the Italian Negroni (exact creator unverified)",
    caffeine: "low",
    bitterness: 5,
    allergens: [],
  },
] as const;
