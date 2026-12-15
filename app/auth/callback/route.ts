import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const PENDING_ADMIN_COOKIE = "brewpath_pending_admin_claim";

/**
 * Exchanges Supabase email confirmation codes for a persisted SSR cookie session.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  let next = searchParams.get("next") ?? "/explore";

  if (!next.startsWith("/") || next.startsWith("//")) {
    next = "/explore";
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      const cookieStore = await cookies();
      const hasCookieClaim =
        cookieStore.get(PENDING_ADMIN_COOKIE)?.value === "1";

      const {
        data: { user },
      } = await supabase.auth.getUser();
      const hasMetadataClaim = user?.user_metadata?.requested_admin === true;

      if (hasCookieClaim || hasMetadataClaim) {
        await supabase.rpc("claim_admin_role");
        if (hasMetadataClaim) {
          await supabase.auth.updateUser({
            data: { requested_admin: false },
          });
        }
      }

      const { data: isAdmin } = await supabase.rpc("check_is_current_admin");
      if (isAdmin === true) {
        next = "/admin";
      }

      const response = NextResponse.redirect(`${origin}${next}`);
      response.cookies.delete(PENDING_ADMIN_COOKIE);
      return response;
    }
  }

  const errorResponse = NextResponse.redirect(
    `${origin}/?authError=confirmation_failed#auth-gateway`
  );
  errorResponse.cookies.delete(PENDING_ADMIN_COOKIE);
  return errorResponse;
}
