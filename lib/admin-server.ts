import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

type ServerSupabaseClient = Awaited<ReturnType<typeof createClient>>;

export type AdminAuthResult =
  | { ok: true; supabase: ServerSupabaseClient; user: User }
  | { ok: false; status: 401 | 403; error: string };

/**
 * Verifies both an authenticated Supabase session (via auth.getUser) AND
 * active membership in public.admin_registry (via check_is_current_admin).
 */
export async function requireAdminContext(): Promise<AdminAuthResult> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      status: 401,
      error: "Authentication required.",
    };
  }

  const { data: isAdmin, error: adminError } = await supabase.rpc(
    "check_is_current_admin",
  );

  if (adminError || isAdmin !== true) {
    return {
      ok: false,
      status: 403,
      error: "Administrator privileges required.",
    };
  }

  return { ok: true, supabase, user };
}
