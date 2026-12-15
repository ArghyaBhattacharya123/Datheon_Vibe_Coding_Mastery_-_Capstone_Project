import { NextResponse } from "next/server";
import { adminUuidSchema } from "@/lib/admin";
import { requireAdminContext } from "@/lib/admin-server";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = crypto.randomUUID().slice(0, 8);
  const auth = await requireAdminContext();

  if (!auth.ok) {
    console.warn("[admin]", {
      route: "/api/admin/users/[id]",
      requestId,
      status: auth.status,
      errorType: "unauthorized",
    });
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const parsedId = adminUuidSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json(
      { error: "Invalid user identifier." },
      { status: 400 },
    );
  }

  if (parsedId.data === auth.user.id) {
    return NextResponse.json(
      {
        error:
          "Active admin self-deletion is blocked here. Use the dedicated Delete Admin Account control instead.",
      },
      { status: 400 },
    );
  }

  const { data, error } = await auth.supabase.rpc("admin_delete_user", {
    p_target_user_id: parsedId.data,
  });

  if (error) {
    console.error("[admin]", {
      route: "/api/admin/users/[id]",
      requestId,
      errorType: error.code ?? "delete_user_failed",
    });
    return NextResponse.json(
      { error: "Unable to delete the selected user." },
      { status: 500 },
    );
  }

  if (data !== true) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
