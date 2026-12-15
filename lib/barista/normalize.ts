import { COFFEES, type CoffeeEntry } from "@/data/coffees";

export const DRINK_TYPO_ALIASES: Record<string, string> = {
  espreso: "espresso",
  espressso: "espresso",
  expresso: "espresso",
  capachino: "cappuccino",
  capuchino: "cappuccino",
  cappucino: "cappuccino",
  capuccino: "cappuccino",
  cappachino: "cappuccino",
  amaricano: "americano",
  amerikano: "americano",
  amricano: "americano",
  "ice coffe": "iced-coffee",
  "ice coffee": "iced-coffee",
  "iced coffe": "iced-coffee",
  "ice cofe": "iced-coffee",
  latte: "caffe-latte",
  late: "caffe-latte",
  "ice latte": "iced-latte",
  "iced late": "iced-latte",
  macchiato: "espresso-macchiato",
  mocha: "caffe-mocha",
  "egg coffee": "vietnamese-egg-coffee",
  "vietnamese coffee": "vietnamese-iced-coffee",
  "pour over": "pour-over",
  "drip coffee": "filter-drip-coffee",
  "filter coffee": "filter-drip-coffee",
  moka: "moka-pot-coffee",
  v60: "pour-over",
  chemex: "pour-over",
  irishman: "nutty-irishman",
  shakerato: "caffe-shakerato",
};

export function normalizeBaristaText(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[-/_]/g, " ")
    .replace(/[^a-z0-9.\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Strips punctuation cleanly (without periods/hyphens) for catalog phrase matching.
 */
export function normalizeCatalogPhrase(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[-/_]/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Collapses 3+ repeated consecutive letters (e.g. espressso -> espresso)
 * and also provides a full double-letter skeleton (espreso).
 */
export function collapseRepeatedLetters(text: string): string {
  return text.replace(/([a-z])\1{2,}/g, "$1");
}

export function collapseAllRepeatedLetters(text: string): string {
  return text.replace(/([a-z])\1+/g, "$1");
}

/**
 * Hand-written iterative Levenshtein edit distance (zero external libraries).
 */
export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);

  for (let j = 0; j <= b.length; j += 1) {
    prev[j] = j;
  }

  for (let i = 1; i <= a.length; i += 1) {
    curr[0] = i;
    const chA = a.charCodeAt(i - 1);
    for (let j = 1; j <= b.length; j += 1) {
      const cost = chA === b.charCodeAt(j - 1) ? 0 : 1;
      const del = prev[j] + 1;
      const ins = curr[j - 1] + 1;
      const sub = prev[j - 1] + cost;
      curr[j] = del < ins ? (del < sub ? del : sub) : ins < sub ? ins : sub;
    }
    for (let j = 0; j <= b.length; j += 1) {
      prev[j] = curr[j];
    }
  }

  return prev[b.length];
}

export function lengthScaledThreshold(targetLength: number): number {
  if (targetLength <= 4) return 1;
  if (targetLength <= 9) return 2;
  return 3;
}

interface CatalogSearchKey {
  coffee: CoffeeEntry;
  norm: string;
  skeleton: string;
}

const CATALOG_KEYS: readonly CatalogSearchKey[] = (() => {
  const keys: CatalogSearchKey[] = [];
  const seen = new Set<string>();

  function pushKey(phrase: string, coffee: CoffeeEntry) {
    const norm = collapseRepeatedLetters(normalizeCatalogPhrase(phrase));
    if (!norm || norm.length < 3) return;
    const dedupe = `${coffee.slug}::${norm}`;
    if (seen.has(dedupe)) return;
    seen.add(dedupe);
    keys.push({
      coffee,
      norm,
      skeleton: collapseAllRepeatedLetters(norm),
    });
  }

  for (const coffee of COFFEES) {
    pushKey(coffee.slug.replace(/-/g, " "), coffee);
    pushKey(coffee.name, coffee);
    const noParens = coffee.name.replace(/\([^)]*\)/g, " ").trim();
    if (noParens) {
      pushKey(noParens, coffee);
    }
    if (noParens.includes("/")) {
      for (const part of noParens.split("/")) {
        if (part.trim().length >= 4) pushKey(part.trim(), coffee);
      }
    }
  }

  return keys;
})();

const COFFEE_BY_SLUG = new Map(COFFEES.map((c) => [c.slug, c]));

export type CatalogMatchOutcome =
  | { kind: "matched"; coffee: CoffeeEntry; distance: number }
  | { kind: "ambiguous"; candidates: CoffeeEntry[] }
  | { kind: "blocked"; blockedCoffee: CoffeeEntry }
  | { kind: "none" };

function stripPoliteDrinkWrapper(phrase: string): string {
  return phrase
    .replace(
      /^(?:hi|hey|hello)?\s*(?:please|could i get|can i get|can i have|i would like|i want|give me|get me|tell me about|what is|whats|how about|maybe)\s+/i,
      "",
    )
    .replace(/^(?:a|an|the)\s+/i, "")
    .replace(/^(?:cup|glass|mug|shot)\s+of\s+/i, "")
    .replace(/\s+(?:please|thanks|thank you)$/i, "")
    .trim();
}

function singularizeToken(phrase: string): string {
  if (phrase.endsWith("es") && phrase.length > 5) {
    const stem = phrase.slice(0, -2);
    if (
      COFFEE_BY_SLUG.has(stem) ||
      DRINK_TYPO_ALIASES[stem] ||
      CATALOG_KEYS.some((k) => k.norm === stem)
    ) {
      return stem;
    }
  }
  if (phrase.endsWith("s") && phrase.length > 4) {
    const stem = phrase.slice(0, -1);
    if (
      COFFEE_BY_SLUG.has(stem) ||
      DRINK_TYPO_ALIASES[stem] ||
      CATALOG_KEYS.some((k) => k.norm === stem)
    ) {
      return stem;
    }
  }
  return phrase;
}

/**
 * Matches a single drink phrase against safePool (respecting allergen & alcohol exclusions),
 * detecting safety-blocked drinks, exact/alias matches, single typos, and close edit-distance ties.
 */
export function matchSingleDrinkPhrase(
  rawPhrase: string,
  safePool: readonly CoffeeEntry[],
): CatalogMatchOutcome {
  const safeSlugs = new Set(safePool.map((c) => c.slug));
  const cleaned = stripPoliteDrinkWrapper(normalizeCatalogPhrase(rawPhrase));
  if (!cleaned || cleaned.length < 3) return { kind: "none" };

  const collapsed = collapseRepeatedLetters(cleaned);
  const candidateForms = Array.from(
    new Set([
      collapsed,
      singularizeToken(collapsed),
      collapseAllRepeatedLetters(collapsed),
      collapseAllRepeatedLetters(singularizeToken(collapsed)),
    ]),
  );

  // 1. Explicit alias check (handles espreso, capachino, amaricano, ice coffe, etc.)
  for (const form of candidateForms) {
    const aliasSlug = DRINK_TYPO_ALIASES[form];
    if (aliasSlug) {
      const target = COFFEE_BY_SLUG.get(aliasSlug);
      if (target) {
        if (!safeSlugs.has(target.slug)) {
          return { kind: "blocked", blockedCoffee: target };
        }
        return { kind: "matched", coffee: target, distance: 0 };
      }
    }
  }

  // 2. Exact normalized match across full catalog first to detect safety-blocked items cleanly
  for (const form of candidateForms) {
    const exactMatch = CATALOG_KEYS.find(
      (k) => k.norm === form || k.skeleton === form,
    );
    if (exactMatch) {
      if (!safeSlugs.has(exactMatch.coffee.slug)) {
        return { kind: "blocked", blockedCoffee: exactMatch.coffee };
      }
      return { kind: "matched", coffee: exactMatch.coffee, distance: 0 };
    }
  }

  // 2b. Ambiguous word-prefix check (e.g., "cafe" -> Cafe au Lait / Cafe con Leche, "kopi" -> Kopi Tubruk / Kopi Tarik)
  if (collapsed.length >= 4) {
    const prefixMatches = Array.from(
      new Map(
        CATALOG_KEYS.filter(
          (k) =>
            safeSlugs.has(k.coffee.slug) &&
            (k.norm.startsWith(`${collapsed} `) ||
              k.skeleton.startsWith(`${collapseAllRepeatedLetters(collapsed)} `)),
        ).map((k) => [k.coffee.slug, k.coffee]),
      ).values(),
    );
    if (prefixMatches.length >= 2) {
      return { kind: "ambiguous", candidates: prefixMatches.slice(0, 2) };
    }
  }

  // 3. Fuzzy Levenshtein match across full catalog (to catch typos of blocked drinks too)
  const queryNorm = candidateForms[0];
  const querySkel = collapseAllRepeatedLetters(queryNorm);

  const bestBySlug = new Map<
    string,
    { coffee: CoffeeEntry; dist: number; targetLen: number }
  >();

  for (const key of CATALOG_KEYS) {
    const d1 = levenshteinDistance(queryNorm, key.norm);
    const d2 = levenshteinDistance(querySkel, key.skeleton);
    const dist = Math.min(d1, d2);
    const maxLen = Math.max(queryNorm.length, key.norm.length);
    const threshold = lengthScaledThreshold(maxLen);

    if (dist <= threshold) {
      const existing = bestBySlug.get(key.coffee.slug);
      if (!existing || dist < existing.dist) {
        bestBySlug.set(key.coffee.slug, {
          coffee: key.coffee,
          dist,
          targetLen: key.norm.length,
        });
      }
    }
  }

  if (bestBySlug.size === 0) {
    return { kind: "none" };
  }

  const ranked = Array.from(bestBySlug.values()).sort(
    (a, b) =>
      a.dist - b.dist ||
      Math.abs(a.targetLen - queryNorm.length) -
        Math.abs(b.targetLen - queryNorm.length),
  );

  // Separate safe matches vs safety-blocked closest hit
  const safeRanked = ranked.filter((item) => safeSlugs.has(item.coffee.slug));
  const bestOverall = ranked[0];

  if (!safeSlugs.has(bestOverall.coffee.slug) && bestOverall.dist <= 1) {
    return { kind: "blocked", blockedCoffee: bestOverall.coffee };
  }

  if (safeRanked.length === 0) {
    return { kind: "blocked", blockedCoffee: bestOverall.coffee };
  }

  const best = safeRanked[0];
  if (best.dist === 0) {
    return { kind: "matched", coffee: best.coffee, distance: 0 };
  }

  const closeCompetitors = safeRanked.filter(
    (item) =>
      item.coffee.slug !== best.coffee.slug &&
      item.dist <= best.dist + 0 &&
      item.dist <= lengthScaledThreshold(item.targetLen),
  );

  // Also flag near-ties within +1 edit distance when lengths are virtually identical
  const nearRunnerUp = safeRanked.find(
    (item) =>
      item.coffee.slug !== best.coffee.slug &&
      item.dist === best.dist + 1 &&
      Math.abs(item.targetLen - best.targetLen) <= 2 &&
      best.dist >= 1,
  );

  if (closeCompetitors.length > 0) {
    return {
      kind: "ambiguous",
      candidates: [best.coffee, closeCompetitors[0].coffee],
    };
  }

  if (nearRunnerUp && queryNorm.length <= 12) {
    return {
      kind: "ambiguous",
      candidates: [best.coffee, nearRunnerUp.coffee],
    };
  }

  return { kind: "matched", coffee: best.coffee, distance: best.dist };
}

const EXPLORATORY_WORDS_REGEX =
  /\b(mood|feeling|feel like|craving|surprise|recommend|suggest|match|pair|something|anything|tired|awake|focus|focused|cozy|bright|crisp|light|bold|sweet|bitter|heavy|morning|afternoon|evening|night|today|already had|diary|dairy free|nut free|egg free|soy free|allergy|allergies|what should)\b/i;

/**
 * Layer 1 Entrypoint: Checks whether the user typed a direct drink name / typo
 * lookup rather than an exploratory craving or cart command.
 */
export function matchCatalogLookupLayer1(
  rawMessage: string,
  safePool: readonly CoffeeEntry[],
): CatalogMatchOutcome {
  const cleaned = stripPoliteDrinkWrapper(normalizeCatalogPhrase(rawMessage));
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0 || words.length > 4) {
    return { kind: "none" };
  }
  if (EXPLORATORY_WORDS_REGEX.test(rawMessage)) {
    return { kind: "none" };
  }
  return matchSingleDrinkPhrase(cleaned, safePool);
}
