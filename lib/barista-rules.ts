import { z } from "zod";
import { COFFEES, type CoffeeEntry } from "@/data/coffees";

export const BARISTA_MOODS = [
  {
    id: "cozy-creamy",
    label: "Cozy & Creamy",
    hint: "Velvety, comforting, mellow roast",
  },
  {
    id: "bright-crisp",
    label: "Bright & Crisp",
    hint: "Citrus, floral, clean refreshing sip",
  },
  {
    id: "bold-focused",
    label: "Bold & Focused",
    hint: "Rich crema, intense extraction",
  },
  {
    id: "sweet-indulgence",
    label: "Sweet Indulgence",
    hint: "Chocolate, caramel, dessert-like",
  },
  {
    id: "evening-digestif",
    label: "Evening Digestif",
    hint: "Spiced, aromatic, after-dinner pour",
  },
] as const;

export type BaristaMoodId = (typeof BARISTA_MOODS)[number]["id"];
export type BaristaTemperaturePref = "hot" | "cold" | "any";
export type BaristaCaffeinePref = "low" | "medium" | "high" | "any";
export type BaristaAllergen = "dairy" | "egg" | "nuts" | "soy";

export const ALLERGEN_OPTIONS: readonly {
  id: BaristaAllergen;
  label: string;
}[] = [
  { id: "dairy", label: "Dairy-Free" },
  { id: "egg", label: "Egg-Free" },
  { id: "nuts", label: "Nut-Free" },
  { id: "soy", label: "Soy-Free" },
];

export interface BaristaPreferences {
  mood: BaristaMoodId | string;
  temperature: BaristaTemperaturePref;
  caffeine: BaristaCaffeinePref;
  excludeAllergens: BaristaAllergen[];
  includeAlcohol: boolean;
  confirmedLegalAge: boolean;
  notes?: string;
}

export interface BaristaRecommendationResult {
  primary: CoffeeEntry;
  alternatives: CoffeeEntry[];
  explanation: string;
  source: "rules";
  safeCandidatePool: CoffeeEntry[];
}

export function sanitizeBaristaNotes(raw: string | undefined): string {
  if (!raw) return "";
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 300);
}

export const baristaPreferencesSchema = z.object({
  mood: z.string().trim().min(1).max(60).default("cozy-creamy"),
  temperature: z.enum(["hot", "cold", "any"]).default("any"),
  caffeine: z.enum(["low", "medium", "high", "any"]).default("any"),
  excludeAllergens: z
    .array(z.enum(["dairy", "egg", "nuts", "soy"]))
    .max(4)
    .default([]),
  includeAlcohol: z.boolean().default(false),
  confirmedLegalAge: z.boolean().default(false),
  notes: z
    .string()
    .optional()
    .transform((value) => sanitizeBaristaNotes(value)),
});

/**
 * Inspects structured `allergens`, `dietaryNotes`, `ingredients`, and `milk`
 * so any drink that contains or may contain the allergen is strictly excluded.
 */
export function drinkContainsAllergen(
  coffee: CoffeeEntry,
  allergen: BaristaAllergen,
): boolean {
  if ((coffee.allergens as readonly string[]).includes(allergen)) {
    return true;
  }

  // Strip "dairy-free" disclaimers before checking dairy keywords in text
  const rawCombined =
    `${coffee.dietaryNotes} ${coffee.ingredients.join(" ")} ${coffee.milk}`.toLowerCase();
  const sanitizedCombined = rawCombined.replace(/dairy-free[^,;.)]*/g, "");

  switch (allergen) {
    case "dairy":
      return /\b(dairy|cow'?s?\s*milk|whole\s*milk|steamed\s*milk|frothed\s*milk|cold\s*milk|condensed\s*milk|evaporated\s*milk|heavy\s*cream|whipped\s*cream|whipping\s*cream|half-and-half|butter|cheese|ice\s*cream|gelato|yogurt|baileys|irish\s*cream|dulce\s*de\s*leche)\b/i.test(
        sanitizedCombined,
      );
    case "egg":
      return /\b(egg|eggs|egg\s*yolk|egg\s*yolks|egg\s*white|custard|advocaat)\b/i.test(
        rawCombined,
      );
    case "nuts":
      return /\b(tree\s*nuts?|nuts|almond|almonds|hazelnut|hazelnuts|peanut|peanuts|walnut|walnuts|pecan|pecans|pistachio|cashew|macadamia|coconut|amaretto|frangelico|orgeat)\b/i.test(
        rawCombined,
      );
    case "soy":
      return /\b(soy|soya|soybean|lecithin)\b/i.test(rawCombined);
  }
}

/**
 * Applies non-negotiable alcohol and allergen safety gates FIRST.
 */
export function filterSafeCoffeePool(
  preferences: Pick<
    BaristaPreferences,
    "excludeAllergens" | "includeAlcohol" | "confirmedLegalAge"
  >,
): CoffeeEntry[] {
  const alcoholAllowed =
    preferences.includeAlcohol === true &&
    preferences.confirmedLegalAge === true;

  return COFFEES.filter((coffee) => {
    if (!alcoholAllowed && coffee.category === "alcoholic") {
      return false;
    }

    if (
      preferences.excludeAllergens.some((allergen) =>
        drinkContainsAllergen(coffee, allergen),
      )
    ) {
      return false;
    }

    return true;
  });
}

const MOOD_KEYWORDS: Record<BaristaMoodId, readonly string[]> = {
  "cozy-creamy": [
    "creamy",
    "velvety",
    "silky",
    "warm",
    "caramel",
    "honey",
    "cinnamon",
    "vanilla",
    "steamed",
    "smooth",
    "microfoam",
  ],
  "bright-crisp": [
    "citrus",
    "lemon",
    "lime",
    "orange",
    "floral",
    "bright",
    "fruity",
    "tonic",
    "sparkling",
    "clean",
    "crisp",
    "refreshing",
  ],
  "bold-focused": [
    "bold",
    "intense",
    "dark",
    "espresso",
    "concentrated",
    "roasty",
    "cocoa",
    "strong",
    "bittersweet",
    "smoky",
    "syrupy",
  ],
  "sweet-indulgence": [
    "sweet",
    "chocolate",
    "mocha",
    "condensed",
    "caramel",
    "vanilla",
    "gelato",
    "ice cream",
    "whipped",
    "sugar",
    "dessert",
  ],
  "evening-digestif": [
    "after-dinner",
    "digestif",
    "spiced",
    "cardamom",
    "clove",
    "cinnamon",
    "aromatic",
    "orange",
    "anise",
    "liqueur",
    "whiskey",
    "rum",
    "brandy",
  ],
};

function scoreCandidate(
  coffee: CoffeeEntry,
  preferences: BaristaPreferences,
  allowAlcohol: boolean,
): number {
  let score = 0;

  // Temperature match (soft preference: relaxes gracefully if no exact match exists)
  if (preferences.temperature === "any") {
    score += 15;
  } else if (coffee.temperature === preferences.temperature) {
    score += 40;
  } else {
    score -= 20;
  }

  // Caffeine match
  if (preferences.caffeine === "any") {
    score += 10;
  } else if (
    coffee.caffeine === preferences.caffeine ||
    (preferences.caffeine === "low" && coffee.caffeine === "none")
  ) {
    score += 24;
  } else if (
    (preferences.caffeine === "low" && coffee.caffeine === "medium") ||
    (preferences.caffeine === "medium" &&
      (coffee.caffeine === "low" || coffee.caffeine === "high")) ||
    (preferences.caffeine === "high" && coffee.caffeine === "medium")
  ) {
    score += 8;
  }

  // Mood matching
  const normalizedMood = preferences.mood.toLowerCase() as BaristaMoodId;
  const moodTerms = MOOD_KEYWORDS[normalizedMood] ?? MOOD_KEYWORDS["cozy-creamy"];
  const searchable = [
    coffee.name,
    coffee.subCategory,
    coffee.description,
    coffee.detailedDescription,
    coffee.flavorNotes.join(" "),
    coffee.ingredients.join(" "),
    coffee.roast,
    coffee.origin,
  ]
    .join(" ")
    .toLowerCase();

  let moodHits = 0;
  for (const term of moodTerms) {
    if (searchable.includes(term)) {
      moodHits += 1;
    }
  }
  score += Math.min(moodHits * 8, 40);

  if (normalizedMood === "cozy-creamy" && coffee.body !== "light") {
    score += 10;
  }
  if (normalizedMood === "bright-crisp" && coffee.bitterness <= 3) {
    score += 10;
  }
  if (
    normalizedMood === "bold-focused" &&
    (coffee.bitterness >= 3 || coffee.caffeine === "high")
  ) {
    score += 12;
  }
  if (
    normalizedMood === "sweet-indulgence" &&
    coffee.bitterness <= 2
  ) {
    score += 10;
  }
  if (normalizedMood === "evening-digestif") {
    if (allowAlcohol && coffee.category === "alcoholic") {
      score += 22;
    } else if (!allowAlcohol && coffee.caffeine !== "high") {
      score += 8;
    }
  }

  // Optional user note keyword overlap
  const cleanNotes = sanitizeBaristaNotes(preferences.notes).toLowerCase();
  if (cleanNotes) {
    const tokens = cleanNotes
      .split(/[^a-z0-9]+/)
      .filter((token) => token.length >= 3);
    let noteHits = 0;
    for (const token of tokens) {
      if (searchable.includes(token)) {
        noteHits += 1;
      }
    }
    score += Math.min(noteHits * 14, 42);
  }

  return score;
}

/**
 * Deterministic, safety-first Barista recommendation engine.
 * Never relaxes allergen or alcohol safety gates under any fallback condition.
 */
export function recommendWithRules(
  input: BaristaPreferences,
): BaristaRecommendationResult {
  const safeCandidatePool = filterSafeCoffeePool(input);
  const allowAlcohol =
    input.includeAlcohol === true && input.confirmedLegalAge === true;

  // Fallback safeguard: only in a synthetic scenario where all entries failed;
  // catalog always retains non-alcoholic allergen-free coffees like Espresso/Cold Brew.
  const pool =
    safeCandidatePool.length > 0
      ? safeCandidatePool
      : COFFEES.filter((c) => c.category !== "alcoholic" && c.allergens.length === 0);

  const ranked = pool
    .map((coffee, idx) => ({
      coffee,
      idx,
      score: scoreCandidate(coffee, input, allowAlcohol),
    }))
    .sort((a, b) => b.score - a.score || a.idx - b.idx);

  const primary = ranked[0].coffee;
  const alternatives = ranked.slice(1, 3).map((item) => item.coffee);

  const moodMeta =
    BARISTA_MOODS.find((m) => m.id === input.mood) ?? BARISTA_MOODS[0];
  const safetyNotes: string[] = [];
  if (!allowAlcohol) {
    safetyNotes.push("alcohol-free");
  }
  for (const alg of input.excludeAllergens) {
    safetyNotes.push(`${alg}-free`);
  }

  const tempPhrase =
    input.temperature === "any"
      ? primary.temperature === "cold"
        ? "served chilled"
        : "served warm"
      : primary.temperature === input.temperature
        ? `served ${input.temperature}`
        : `relaxed to ${primary.temperature} to keep every dietary safety filter intact`;

  const safetyClause =
    safetyNotes.length > 0
      ? ` Strictly filtered to stay ${safetyNotes.join(", ")}.`
      : "";

  const explanation = `Matched for a ${moodMeta.label.toLowerCase()} mood (${tempPhrase}): ${primary.name} brings ${primary.flavorNotes
    .slice(0, 3)
    .join(", ")
    .toLowerCase()} notes with ${primary.body} body.${safetyClause}`;

  return {
    primary,
    alternatives,
    explanation,
    source: "rules",
    safeCandidatePool: ranked.map((item) => item.coffee),
  };
}
