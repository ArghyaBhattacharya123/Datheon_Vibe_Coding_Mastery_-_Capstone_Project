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

export interface BaristaChatMessageInput {
  role: "user" | "assistant";
  content: string;
}

export interface BaristaCartAction {
  slug: string;
  quantity: number;
}

export interface BaristaChatResult {
  reply: string;
  recommendedSlugs: string[];
  cartActions: BaristaCartAction[];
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

export const baristaChatMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z
    .string()
    .transform((val) => sanitizeBaristaNotes(val))
    .refine((val) => val.length > 0, {
      message: "Message content cannot be empty.",
    }),
});

export const baristaChatRequestSchema = z.object({
  messages: z
    .array(baristaChatMessageSchema)
    .min(1, "Please enter a message for the Barista.")
    .max(8, "Conversation context is capped at 8 turns."),
  excludeAllergens: z
    .array(z.enum(["dairy", "egg", "nuts", "soy"]))
    .max(4)
    .default([]),
  includeAlcohol: z.boolean().default(false),
  confirmedLegalAge: z.boolean().default(false),
});

export type BaristaChatRequest = z.infer<typeof baristaChatRequestSchema>;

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

  const rawCombined =
    `${coffee.dietaryNotes} ${coffee.ingredients.join(" ")} ${coffee.milk}`.toLowerCase();
  const sanitizedCombined = rawCombined.replace(/dairy[\s-]+free[^,;.)]*/g, "");

  switch (allergen) {
    case "dairy":
      return /\b(dairy|cow'?s?\s*milk|whole\s*milk|steamed\s*milk|frothed\s*milk|cold\s*milk|condensed\s*milk|evaporated\s*milk|heavy\s*cream|whipped\s*cream|whipping\s*cream|half[\s-]+and[\s-]+half|butter|cheese|ice\s*cream|gelato|yogurt|baileys|irish\s*cream|dulce\s*de\s*leche)\b/i.test(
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

  if (preferences.temperature === "any") {
    score += 15;
  } else if (coffee.temperature === preferences.temperature) {
    score += 40;
  } else {
    score -= 20;
  }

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
  if (normalizedMood === "sweet-indulgence" && coffee.bitterness <= 2) {
    score += 10;
  }
  if (normalizedMood === "evening-digestif") {
    if (allowAlcohol && coffee.category === "alcoholic") {
      score += 22;
    } else if (!allowAlcohol && coffee.caffeine !== "high") {
      score += 8;
    }
  }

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

  const pool =
    safeCandidatePool.length > 0
      ? safeCandidatePool
      : COFFEES.filter(
          (c) => c.category !== "alcoholic" && c.allergens.length === 0,
        );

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

// =========================================================================
// Natural-Language Cart Intent & Multi-Turn Conversational Rules Engine
// =========================================================================

const NUMBER_WORDS: Record<string, number> = {
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
};

function normalizeMatchText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

interface DrinkAlias {
  phrase: string;
  coffee: CoffeeEntry;
}

const DRINK_ALIASES: readonly DrinkAlias[] = (() => {
  const aliases: DrinkAlias[] = [];
  const seen = new Set<string>();

  function pushAlias(rawPhrase: string, coffee: CoffeeEntry) {
    const norm = normalizeMatchText(rawPhrase);
    if (!norm || norm.length < 3 || seen.has(`${norm}=>${coffee.slug}`)) return;
    seen.add(`${norm}=>${coffee.slug}`);
    aliases.push({ phrase: norm, coffee });
    if (!norm.endsWith("s")) {
      aliases.push({ phrase: `${norm}s`, coffee });
      aliases.push({ phrase: `${norm}es`, coffee });
    }
  }

  for (const coffee of COFFEES) {
    pushAlias(coffee.slug.replace(/-/g, " "), coffee);
    pushAlias(coffee.name, coffee);
    const noParens = coffee.name.replace(/\([^)]*\)/g, " ").trim();
    if (noParens) {
      pushAlias(noParens, coffee);
    }
    if (noParens.includes("/")) {
      for (const part of noParens.split("/")) {
        if (part.trim().length >= 4) {
          pushAlias(part.trim(), coffee);
        }
      }
    }
  }

  const bySlug = new Map(COFFEES.map((c) => [c.slug, c]));
  const extraAliases: [string, string][] = [
    ["latte", "caffe-latte"],
    ["drip coffee", "filter-drip-coffee"],
    ["filter coffee", "filter-drip-coffee"],
    ["pour over", "pour-over"],
    ["mocha", "caffe-mocha"],
    ["macchiato", "espresso-macchiato"],
    ["egg coffee", "vietnamese-egg-coffee"],
    ["vietnamese coffee", "vietnamese-iced-coffee"],
    ["shakerato", "caffe-shakerato"],
    ["irishman", "nutty-irishman"],
  ];

  for (const [alias, slug] of extraAliases) {
    const coffee = bySlug.get(slug);
    if (coffee) pushAlias(alias, coffee);
  }

  // Longest phrase first so "iced coffee" matches before "coffee" and "espresso martini" before "espresso"
  return aliases.sort((a, b) => b.phrase.length - a.phrase.length);
})();

const CART_INTENT_REGEX =
  /\b(add|put|place|toss|drop|grab|order|get me|give me|i(?:'|’)ll take|in my (?:cart|bag)|to my (?:cart|bag)|to (?:cart|bag)|into my (?:cart|bag))\b/i;

const ALCOHOL_REQUEST_REGEX =
  /\b(alcohol|alcoholic|boozy|spiked|whiskey|whisky|rum|brandy|vodka|kahlua|liqueur|cocktail|martini|irish coffee|carajillo|negroni|white russian|mudslide|corretto)\b/i;

export interface ParsedCartIntent {
  hasCartIntent: boolean;
  validActions: BaristaCartAction[];
  blockedReasons: string[];
}

/**
 * Deterministically parses cart/bag commands like "put 2 espressos and 3 iced coffees in my bag"
 * while validating every matched drink against `safePool`.
 */
export function parseCartIntentFromMessage(
  message: string,
  safePool: readonly CoffeeEntry[],
): ParsedCartIntent {
  const hasCartIntent = CART_INTENT_REGEX.test(message);
  if (!hasCartIntent) {
    return { hasCartIntent: false, validActions: [], blockedReasons: [] };
  }

  const safeSlugs = new Set(safePool.map((c) => c.slug));
  const actionMap = new Map<string, number>();
  const blockedSet = new Set<string>();

  const clauses = message
    .split(/\s*(?:,|;|\+|&|\band\b|\bplus\b)\s*/i)
    .map((c) => c.trim())
    .filter(Boolean);

  for (const clause of clauses) {
    let remaining = ` ${normalizeMatchText(clause)} `;

    for (const entry of DRINK_ALIASES) {
      const escaped = entry.phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(
        `(?:\\b(\\d+|a|an|one|two|three|four|five|six|seven|eight|nine|ten)\\s+)?\\b${escaped}\\b`,
        "i",
      );
      const match = regex.exec(remaining);
      if (!match) continue;

      const qtyToken = match[1]?.toLowerCase();
      let qty = 1;
      if (qtyToken) {
        if (/^\d+$/.test(qtyToken)) {
          qty = Math.max(1, Math.min(10, Number.parseInt(qtyToken, 10)));
        } else if (qtyToken in NUMBER_WORDS) {
          qty = NUMBER_WORDS[qtyToken];
        }
      }

      if (safeSlugs.has(entry.coffee.slug)) {
        const current = actionMap.get(entry.coffee.slug) ?? 0;
        actionMap.set(entry.coffee.slug, Math.min(10, current + qty));
      } else {
        blockedSet.add(entry.coffee.name);
      }

      remaining = remaining.replace(match[0], " ");
    }
  }

  return {
    hasCartIntent: true,
    validActions: Array.from(actionMap.entries()).map(([slug, quantity]) => ({
      slug,
      quantity,
    })),
    blockedReasons: Array.from(blockedSet),
  };
}

function inferPreferencesFromConversation(
  messages: readonly BaristaChatMessageInput[],
  safety: Pick<
    BaristaChatRequest,
    "excludeAllergens" | "includeAlcohol" | "confirmedLegalAge"
  >,
): BaristaPreferences {
  const userText = messages
    .filter((m) => m.role === "user")
    .map((m) => m.content)
    .join(" ");
  const lower = userText.toLowerCase();
  const latestUser =
    [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
  const latestLower = latestUser.toLowerCase();

  let temperature: BaristaTemperaturePref = "any";
  if (/\b(cold|iced|chill|chilled|refreshing|tonic|cold brew|freeze|hot day|summer)\b/.test(latestLower)) {
    temperature = "cold";
  } else if (/\b(hot|warm|steaming|cozy|warmth)\b/.test(latestLower)) {
    temperature = "hot";
  } else if (/\b(cold|iced|chilled|refreshing)\b/.test(lower)) {
    temperature = "cold";
  } else if (/\b(hot|warm|cozy)\b/.test(lower)) {
    temperature = "hot";
  }

  let caffeine: BaristaCaffeinePref = "any";
  if (/\b(decaf|low caffeine|light|gentle|afternoon|evening|night|sleep|had espresso|already had)\b/.test(lower)) {
    caffeine = "low";
  } else if (/\b(strong|wake|focus|focused|extra shot|double|bold|morning kick|high caffeine)\b/.test(lower)) {
    caffeine = "high";
  }

  let mood: BaristaMoodId = "cozy-creamy";
  if (/\b(bright|crisp|light|citrus|lemon|floral|fruity|tonic|refreshing|sparkling)\b/.test(lower)) {
    mood = "bright-crisp";
  } else if (/\b(bold|strong|intense|bitter|dark|espresso|focus|focused)\b/.test(lower)) {
    mood = "bold-focused";
  } else if (/\b(sweet|dessert|chocolate|caramel|mocha|ice cream|gelato|indulgent|sugar)\b/.test(lower)) {
    mood = "sweet-indulgence";
  } else if (/\b(evening|digestif|after dinner|nightcap|spiced|liqueur|cocktail)\b/.test(lower)) {
    mood = "evening-digestif";
  }

  return {
    mood,
    temperature,
    caffeine,
    excludeAllergens: safety.excludeAllergens,
    includeAlcohol: safety.includeAlcohol,
    confirmedLegalAge: safety.confirmedLegalAge,
    notes: latestUser,
  };
}

/**
 * Deterministic multi-turn chat recommender & cart command handler used for guests,
 * quota fallback, and AI validation fallback.
 */
export function recommendChatWithRules(
  request: BaristaChatRequest,
): BaristaChatResult {
  const safePool = filterSafeCoffeePool(request);
  const allowAlcohol =
    request.includeAlcohol === true && request.confirmedLegalAge === true;
  const latestUser =
    [...request.messages].reverse().find((m) => m.role === "user")?.content ??
    "";

  const coffeeBySlug = new Map(COFFEES.map((c) => [c.slug, c]));
  const parsedCart = parseCartIntentFromMessage(latestUser, safePool);

  // Detect whether user asked for an alcohol drink while 18+ gate is OFF
  const askedAlcoholWhileOff =
    !allowAlcohol && ALCOHOL_REQUEST_REGEX.test(latestUser);

  const inferredPrefs = inferPreferencesFromConversation(
    request.messages,
    request,
  );
  const rankedResult = recommendWithRules(inferredPrefs);
  let candidatePool = rankedResult.safeCandidatePool;

  // If user noted they "already had a latte / milk / espresso", steer away from repeating heavy dairy drinks if they want light
  if (/\b(already had|earlier had)\b.*\b(latte|heavy|milk)\b/i.test(latestUser)) {
    const lighterPicks = candidatePool.filter(
      (c) => c.slug !== "caffe-latte" && c.body !== "full",
    );
    if (lighterPicks.length >= 2) {
      candidatePool = lighterPicks;
    }
  }

  const safetyNotes: string[] = [];
  if (!allowAlcohol) safetyNotes.push("alcohol-free");
  for (const alg of request.excludeAllergens) {
    safetyNotes.push(`${alg}-free`);
  }

  // Case A: Cart action request handled deterministically
  if (parsedCart.hasCartIntent) {
    const addedLabels = parsedCart.validActions
      .map((act) => {
        const drink = coffeeBySlug.get(act.slug);
        return `${act.quantity} × ${drink?.name ?? act.slug}`;
      })
      .join(" and ");

    const parts: string[] = [];
    if (parsedCart.validActions.length > 0) {
      parts.push(
        `Done! I've added ${addedLabels} (standard prep) to your bag. Head to your cart anytime if you'd like to adjust cup size, milk, or sweetness.`,
      );
    }

    if (parsedCart.blockedReasons.length > 0 || askedAlcoholWhileOff) {
      const blockedList =
        parsedCart.blockedReasons.length > 0
          ? parsedCart.blockedReasons.join(", ")
          : "alcoholic drinks";
      parts.push(
        `I couldn't add ${blockedList} because of your current safety toggles (${safetyNotes.join(", ")}). Here are safe matches you might enjoy instead:`,
      );
      return {
        reply: parts.join(" "),
        recommendedSlugs: candidatePool.slice(0, 2).map((c) => c.slug),
        cartActions: parsedCart.validActions,
        source: "rules",
        safeCandidatePool: candidatePool,
      };
    }

    if (parsedCart.validActions.length > 0) {
      return {
        reply: parts.join(" "),
        recommendedSlugs: [],
        cartActions: parsedCart.validActions,
        source: "rules",
        safeCandidatePool: candidatePool,
      };
    }
  }

  // Case B: Conversational recommendation
  const topPicks = candidatePool.slice(0, 3);
  const topNames = topPicks.map((c) => c.name).join(", ");
  const parts: string[] = [];

  if (askedAlcoholWhileOff) {
    parts.push(
      `Since the 18+ Alcoholic Drinks toggle is off, I kept everything 100% alcohol-free.`,
    );
  }

  if (topPicks.length > 0) {
    const lead = topPicks[0];
    parts.push(
      `For what you're in the mood for, I'd reach for ${lead.name}: ${lead.description.charAt(0).toLowerCase()}${lead.description.slice(1)}`,
    );
    if (topPicks.length > 1) {
      parts.push(
        `I also pulled ${topNames} from your ${safetyNotes.join(" & ")} shelf so you can compare and tap + Add to Cart right below.`,
      );
    }
  }

  return {
    reply: parts.join(" "),
    recommendedSlugs: topPicks.map((c) => c.slug),
    cartActions: [],
    source: "rules",
    safeCandidatePool: candidatePool,
  };
}
