import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Exchanges Supabase email confirmation codes for a persisted SSR cookie session.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  let next = searchParams.get("next") ?? "/explore";

  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    next = "/explore";
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      const { data: isAdmin } = await supabase.rpc("check_is_current_admin");
      if (isAdmin === true) {
        next = "/admin";
      }

      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(
    `${origin}/?authError=confirmation_failed#auth-gateway`
  );
}
