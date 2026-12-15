"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";

export const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Please enter your email address.")
    .email("Please enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

export const signUpSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter your name (at least 2 characters).")
    .max(60, "Name must be 60 characters or less."),
  email: z
    .string()
    .trim()
    .min(1, "Please enter your email address.")
    .email("Please enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(100, "Password is too long."),
});

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  requestedAdmin?: boolean;
  signedIn: true;
}

export function deriveDisplayNameFromEmail(email: string): string {
  const localPart = email.split("@")[0] ?? "Explorer";
  const cleaned = localPart
    .replace(/[._-]+/g, " ")
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());
  return cleaned || "Explorer";
}

function mapSupabaseUser(user: User | null): AuthUser | null {
  if (!user || !user.email) {
    return null;
  }

  const metaName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name.trim()
      : typeof user.user_metadata?.name === "string"
        ? user.user_metadata.name.trim()
        : "";

  return {
    id: user.id,
    name: metaName || deriveDisplayNameFromEmail(user.email),
    email: user.email,
    requestedAdmin: user.user_metadata?.requested_admin === true,
    signedIn: true,
  };
}

/**
 * Subscribes to the active Supabase Auth session using `getUser()` and `onAuthStateChange`.
 */
export function useSupabaseUser(): { user: AuthUser | null; loading: boolean } {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const supabase = createClient();

    try {
      window.localStorage.removeItem("brewpath_user");
    } catch {
      // Ignore storage access restrictions
    }

    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (!isMounted) return;
        setUser(mapSupabaseUser(data.user));
        setLoading(false);
      })
      .catch(() => {
        if (!isMounted) return;
        setUser(null);
        setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!isMounted) return;
      setUser(mapSupabaseUser(session?.user ?? null));
      setLoading(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  return { user, loading };
}

/**
 * Signs out the current Supabase user and clears legacy local auth markers.
 */
export async function signOutUser(): Promise<void> {
  const supabase = createClient();
  try {
    window.localStorage.removeItem("brewpath_user");
  } catch {
    // Ignore storage access restrictions
  }
  await supabase.auth.signOut();
}
