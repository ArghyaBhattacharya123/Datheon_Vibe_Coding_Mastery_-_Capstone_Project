import { NextResponse } from "next/server";
import { adminDeleteSelfSchema } from "@/lib/admin";
import { requireAdminContext } from "@/lib/admin-server";

export async function DELETE(request: Request) {
  const requestId = crypto.randomUUID().slice(0, 8);
  const auth = await requireAdminContext();

  if (!auth.ok) {
    console.warn("[admin]", {
      route: "/api/admin/self",
      requestId,
      status: auth.status,
      errorType: "unauthorized",
    });
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  const parsed = adminDeleteSelfSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Confirmation mismatch." },
      { status: 400 },
    );
  }

  const { data, error } = await auth.supabase.rpc("admin_delete_self");

  if (error || data !== true) {
    console.error("[admin]", {
      route: "/api/admin/self",
      requestId,
      errorType: error?.code ?? "delete_self_failed",
    });
    return NextResponse.json(
      { error: "Unable to delete the admin account." },
      { status: 500 },
    );
  }

  await auth.supabase.auth.signOut();
  return NextResponse.json({ ok: true });
}
