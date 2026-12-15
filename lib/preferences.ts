"use client";

import { useSyncExternalStore } from "react";
import type { CartMilk } from "@/lib/cart";
import type { OrderSize, OrderSweetness } from "@/lib/orders";

export const PREFERENCES_STORAGE_KEY = "brewpath_preferences";
const PREFS_EVENT = "brewpath-preferences-updated";

export interface UserPreferences {
  defaultSize: OrderSize;
  defaultMilk: CartMilk;
  defaultSweetness: OrderSweetness;
  avoidDairy: boolean;
  avoidNuts: boolean;
  avoidEggs: boolean;
}

const DEFAULT_PREFERENCES: UserPreferences = {
  defaultSize: "Regular",
  defaultMilk: "Whole",
  defaultSweetness: "50%",
  avoidDairy: false,
  avoidNuts: false,
  avoidEggs: false,
};

let cachedRaw: string | null | undefined;
let cachedPrefs: UserPreferences = DEFAULT_PREFERENCES;

export function getUserPreferences(): UserPreferences {
  if (typeof window === "undefined") return DEFAULT_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (raw === cachedRaw) return cachedPrefs;
    cachedRaw = raw;
    if (!raw) {
      cachedPrefs = DEFAULT_PREFERENCES;
      return DEFAULT_PREFERENCES;
    }
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    cachedPrefs = {
      defaultSize: parsed.defaultSize === "Large" ? "Large" : "Regular",
      defaultMilk:
        parsed.defaultMilk === "Oat" ||
        parsed.defaultMilk === "Almond" ||
        parsed.defaultMilk === "Soy" ||
        parsed.defaultMilk === "None"
          ? parsed.defaultMilk
          : "Whole",
      defaultSweetness:
        parsed.defaultSweetness === "0%" ||
        parsed.defaultSweetness === "50%" ||
        parsed.defaultSweetness === "100%"
          ? parsed.defaultSweetness
          : "50%",
      avoidDairy: Boolean(parsed.avoidDairy),
      avoidNuts: Boolean(parsed.avoidNuts),
      avoidEggs: Boolean(parsed.avoidEggs),
    };
    return cachedPrefs;
  } catch {
    cachedRaw = null;
    cachedPrefs = DEFAULT_PREFERENCES;
    return DEFAULT_PREFERENCES;
  }
}

export function saveUserPreferences(prefs: UserPreferences): UserPreferences {
  if (typeof window !== "undefined") {
    try {
      const raw = JSON.stringify(prefs);
      window.localStorage.setItem(PREFERENCES_STORAGE_KEY, raw);
      cachedRaw = raw;
      cachedPrefs = prefs;
      window.dispatchEvent(new Event(PREFS_EVENT));
    } catch {
      // Ignore storage write errors
    }
  }
  return prefs;
}

function subscribePrefs(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(PREFS_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(PREFS_EVENT, callback);
  };
}

export function useUserPreferences(): UserPreferences {
  return useSyncExternalStore(
    subscribePrefs,
    getUserPreferences,
    () => DEFAULT_PREFERENCES,
  );
}
