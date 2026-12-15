"use client";

import { useSyncExternalStore } from "react";
import { z } from "zod";

export const USER_STORAGE_KEY = "brewpath_user";
export const MOCK_USER_STORAGE_KEY = "brewpath_mock_user";
const AUTH_EVENT = "brewpath-auth-change";

export interface MockUser {
  name: string;
  email: string;
  signedIn: true;
}

export const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Please enter your email address.")
    .pipe(z.email("Please enter a valid email address.")),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters."),
});

export const signUpSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter at least 2 characters for your name.")
    .max(80, "Name must be 80 characters or fewer."),
  email: z
    .string()
    .trim()
    .min(1, "Please enter your email address.")
    .pipe(z.email("Please enter a valid email address.")),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters."),
});

let cachedRaw: string | null | undefined;
let cachedUser: MockUser | null = null;

export function getMockUser(): MockUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw =
      window.localStorage.getItem(USER_STORAGE_KEY) ??
      window.localStorage.getItem(MOCK_USER_STORAGE_KEY);
    if (raw === cachedRaw) return cachedUser;
    cachedRaw = raw;
    if (!raw) {
      cachedUser = null;
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<MockUser>;
    if (
      typeof parsed?.name === "string" &&
      typeof parsed?.email === "string" &&
      parsed?.signedIn === true
    ) {
      cachedUser = {
        name: parsed.name,
        email: parsed.email,
        signedIn: true,
      };
      return cachedUser;
    }
    cachedUser = null;
    return null;
  } catch {
    cachedRaw = null;
    cachedUser = null;
    return null;
  }
}

export function saveMockUser(input: { name: string; email: string }): MockUser {
  const user: MockUser = {
    name: input.name.trim() || "Explorer",
    email: input.email.trim(),
    signedIn: true,
  };
  if (typeof window !== "undefined") {
    const raw = JSON.stringify(user);
    window.localStorage.setItem(USER_STORAGE_KEY, raw);
    window.localStorage.setItem(MOCK_USER_STORAGE_KEY, raw);
    cachedRaw = raw;
    cachedUser = user;
    window.dispatchEvent(new Event(AUTH_EVENT));
  }
  return user;
}

export function clearMockUser(): void {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(USER_STORAGE_KEY);
    window.localStorage.removeItem(MOCK_USER_STORAGE_KEY);
    cachedRaw = null;
    cachedUser = null;
    window.dispatchEvent(new Event(AUTH_EVENT));
  }
}

export function deriveDisplayNameFromEmail(email: string): string {
  const localPart = email.split("@")[0]?.trim() ?? "";
  if (!localPart) return "Coffee Explorer";
  return localPart
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function subscribeAuth(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(AUTH_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(AUTH_EVENT, callback);
  };
}

export function useMockUser(): MockUser | null {
  return useSyncExternalStore(subscribeAuth, getMockUser, () => null);
}
