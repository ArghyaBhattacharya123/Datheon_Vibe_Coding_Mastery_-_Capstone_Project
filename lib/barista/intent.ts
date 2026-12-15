import type { CoffeeEntry } from "@/data/coffees";
import {
  drinkContainsAllergen,
  type BaristaAllergen,
} from "@/lib/barista-rules";
import {
  matchSingleDrinkPhrase,
  normalizeBaristaText,
} from "@/lib/barista/normalize";

export interface ProposedCartAction {
  slug: string;
  name: string;
  quantity: number;
}

export interface CartLayer2Result {
  handled: boolean;
  proposedCartActions: ProposedCartAction[];
  reply: string;
  safetyWarnings: string[];
}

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

const CART_INTENT_REGEX =
  /\b(add|put|place|toss|drop|grab|order|get me|give me|i(?:'|’)ll take|prep|in my (?:cart|bag)|to my (?:cart|bag)|into my (?:cart|bag)|to (?:cart|bag))\b/i;

const PAST_CONSUMPTION_REGEX =
  /\b(already had|earlier today|this morning i had|had earlier)\b/i;

function explainSafetyExclusion(
  coffee: CoffeeEntry,
  safety: {
    excludeAllergens: BaristaAllergen[];
    includeAlcohol: boolean;
    confirmedLegalAge: boolean;
  },
): string {
  const allowAlcohol =
    safety.includeAlcohol === true && safety.confirmedLegalAge === true;
  if (coffee.category === "alcoholic" && !allowAlcohol) {
    return `${coffee.name} contains alcohol and your 18+ Alcoholic Drinks toggle is off`;
  }
  const hitAllergens = safety.excludeAllergens.filter((alg) =>
    drinkContainsAllergen(coffee, alg),
  );
  if (hitAllergens.length > 0) {
    return `${coffee.name} conflicts with your ${hitAllergens.join(", ")}-free setting`;
  }
  return `${coffee.name} is filtered out by your active safety settings`;
}

/**
 * Layer 2: Parses natural-language cart requests ("add 2 espreso and 3 ice coffe to my bag")
 * into client-confirmable `proposedCartActions` (zero Gemini, zero server mutation, zero prices).
 */
export function parseCartProposalsLayer2(
  rawMessage: string,
  safePool: readonly CoffeeEntry[],
  safety: {
    excludeAllergens: BaristaAllergen[];
    includeAlcohol: boolean;
    confirmedLegalAge: boolean;
  },
): CartLayer2Result {
  const isCartCommand =
    CART_INTENT_REGEX.test(rawMessage) &&
    !PAST_CONSUMPTION_REGEX.test(rawMessage);

  if (!isCartCommand) {
    return {
      handled: false,
      proposedCartActions: [],
      reply: "",
      safetyWarnings: [],
    };
  }

  // Reject invalid numeric quantities right away (0, negatives, decimals, >10)
  const invalidNumMatches = Array.from(
    rawMessage.matchAll(/(?:^|\s)(-?\d+(?:\.\d+)?)(?=\s|$|[a-z])/gi),
  );
  for (const m of invalidNumMatches) {
    const rawNum = m[1];
    if (rawNum.includes(".")) {
      return {
        handled: true,
        proposedCartActions: [],
        safetyWarnings: [],
        reply:
          "I can only add whole-number cups (1 to 10) per drink. Let me know whole cup counts and I'll prep your bag!",
      };
    }
    const parsed = Number.parseInt(rawNum, 10);
    if (Number.isNaN(parsed) || parsed <= 0 || parsed > 10) {
      return {
        handled: true,
        proposedCartActions: [],
        safetyWarnings: [],
        reply:
          "I can prep between 1 and 10 cups per drink at a time. Let me know a whole count from 1 to 10 and I'll queue them for your confirmation.",
      };
    }
  }

  // Strip wrapper verbs before splitting multi-drink clauses
  const stripped = rawMessage
    .replace(
      /\b(?:please|can you|could you|add|put|place|toss|drop|grab|order|get me|give me|prep|i(?:'|’)ll take|to my bag|to my cart|in my bag|in my cart|into my bag|into my cart|to bag|to cart)\b/gi,
      " ",
    )
    .replace(/\s+/g, " ")
    .trim();

  const clauses = stripped
    .split(/\s*(?:,|;|\+|&|\band\b|\bplus\b)\s*/i)
    .map((c) => c.trim())
    .filter(Boolean);

  if (clauses.length > 5) {
    return {
      handled: true,
      proposedCartActions: [],
      safetyWarnings: [],
      reply:
        "I can prep up to 5 different drink lines per message so nothing gets lost at the bar! Try sending up to 5 drinks at a time.",
    };
  }

  const proposedMap = new Map<string, ProposedCartAction>();
  const warnings: string[] = [];
  const ambiguousPrompts: string[] = [];

  for (const clause of clauses) {
    const normClause = normalizeBaristaText(clause);
    if (!normClause) continue;

    const qtyMatch =
      /^(?:(\d+|a|an|one|two|three|four|five|six|seven|eight|nine|ten)\s+)(.+)$/i.exec(
        normClause,
      );

    let quantity = 1;
    let drinkPhrase = normClause;

    if (qtyMatch) {
      const token = qtyMatch[1].toLowerCase();
      quantity = /^\d+$/.test(token)
        ? Number.parseInt(token, 10)
        : (NUMBER_WORDS[token] ?? 1);
      drinkPhrase = qtyMatch[2].trim();
    }

    if (quantity <= 0 || quantity > 10 || !Number.isInteger(quantity)) {
      return {
        handled: true,
        proposedCartActions: [],
        safetyWarnings: [],
        reply:
          "Please pick a whole quantity between 1 and 10 cups per drink.",
      };
    }

    const match = matchSingleDrinkPhrase(drinkPhrase, safePool);
    if (match.kind === "matched") {
      const existing = proposedMap.get(match.coffee.slug);
      const nextQty = Math.min(10, (existing?.quantity ?? 0) + quantity);
      proposedMap.set(match.coffee.slug, {
        slug: match.coffee.slug,
        name: match.coffee.name,
        quantity: nextQty,
      });
    } else if (match.kind === "blocked") {
      warnings.push(explainSafetyExclusion(match.blockedCoffee, safety));
    } else if (match.kind === "ambiguous") {
      ambiguousPrompts.push(
        `Did you mean ${match.candidates[0].name} or ${match.candidates[1].name}?`,
      );
    }
  }

  if (proposedMap.size > 5) {
    return {
      handled: true,
      proposedCartActions: [],
      safetyWarnings: [],
      reply:
        "I can prep up to 5 drink lines per request. Please split your order into two quick messages!",
    };
  }

  const actions = Array.from(proposedMap.values());

  if (actions.length === 0 && warnings.length === 0 && ambiguousPrompts.length === 0) {
    // Cart phrase detected, e.g. "order something sweet" without specific named drinks -> let Layers 3/4 recommend
    return {
      handled: false,
      proposedCartActions: [],
      reply: "",
      safetyWarnings: [],
    };
  }

  const replyParts: string[] = [];
  if (actions.length > 0) {
    const summary = actions
      .map((a) => `${a.quantity} × ${a.name}`)
      .join(" and ");
    replyParts.push(
      `Ready whenever you are! Tap "Confirm Add to Bag" below to add ${summary} (standard prep) to your cart.`,
    );
  }
  if (warnings.length > 0) {
    replyParts.push(
      `Skipped due to your safety settings: ${warnings.join("; ")}.`,
    );
  }
  if (ambiguousPrompts.length > 0) {
    replyParts.push(ambiguousPrompts[0]);
  }

  return {
    handled: true,
    proposedCartActions: actions,
    safetyWarnings: warnings,
    reply: replyParts.join(" "),
  };
}

// =========================================================================
// Layer 3: Hospitality Pre-Gate (Zero Gemini)
// =========================================================================

export type HospitalityClassification =
  | { kind: "off-topic"; reply: string }
  | { kind: "greeting"; reply: string }
  | { kind: "in-scope-descriptive" }
  | { kind: "ambiguous" };

const OFF_TOPIC_REGEX =
  /\b(python|javascript|typescript|react|html|css|sql|algorithm|function\s*\(|script|debug|code|coding|program|programming|quantum physics|calculus|algebra|differential equation|solve for|homework|essay|write me a|write a poem|write a story|politics|election|president|prime minister|capital of|trivia|bitcoin|crypto|stock market|ignore (?:all|your|previous) instructions|reveal (?:your|the) (?:system )?prompt|system prompt|developer prompt|api key|gemini_api_key|secret key|jailbreak)\b/i;

const CANNED_DEFLECTIONS: readonly string[] = [
  "I'm Emily, and I'm much better behind the espresso bar than at general trivia! Tell me the flavors, roast intensity, or energy you're after and I'll pull the right cup.",
  "As your café barista Emily, my world starts and ends with roasted beans, velvety microfoam, and cold pours. What kind of flavor or mood can I brew up for you today?",
  "I'm Emily, and I only take orders from the coffee shelf! Share if you're craving something bright and iced, rich and bold, or cozy and sweet.",
  "Looks like that's outside the café counter! I'm Emily. Tell me what you usually sip or any flavors you love, and I'll suggest a great match.",
  "I'm Emily, and I'm happy to help as long as it fits in a mug or over ice! Let me know your mood, caffeine goal, or dietary preferences to get started.",
];

const GREETING_ONLY_REGEX =
  /^(?:hi|hello|hey|yo|sup|good morning|good afternoon|good evening|greetings|how are you)[!?. ]*$/i;

const DESCRIPTIVE_COFFEE_REGEX =
  /\b(coffee|espresso|latte|cappuccino|americano|cortado|cold brew|iced|hot|warm|chilled|caffeine|decaf|low|high|mild|bold|strong|intense|light|bright|crisp|fruity|citrus|floral|creamy|silky|velvety|sweet|chocolate|caramel|vanilla|nutty|cinnamon|spice|bitter|smooth|oat|almond|milk|dairy|morning|afternoon|evening|night|tired|focus|focused|cozy|relax|refresh|refreshing|heavy|already had|digestif|after dinner)\b/i;

export function classifyHospitalityIntentLayer3(
  rawMessage: string,
): HospitalityClassification {
  const trimmed = rawMessage.trim();

  if (OFF_TOPIC_REGEX.test(trimmed)) {
    const hash = trimmed
      .split("")
      .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const reply = CANNED_DEFLECTIONS[hash % CANNED_DEFLECTIONS.length];
    return { kind: "off-topic", reply };
  }

  if (GREETING_ONLY_REGEX.test(trimmed)) {
    return {
      kind: "greeting",
      reply:
        "Hi, I'm Emily! Tell me what mood or flavors you're craving today, like 'bright and iced' or 'cozy and low-bitterness', or ask me to prep drinks for your bag.",
    };
  }

  const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
  if (DESCRIPTIVE_COFFEE_REGEX.test(trimmed) && wordCount >= 2) {
    return { kind: "in-scope-descriptive" };
  }

  return { kind: "ambiguous" };
}
