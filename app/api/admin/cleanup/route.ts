import { NextResponse } from "next/server";
import { adminCleanupSchema } from "@/lib/admin";
import { requireAdminContext } from "@/lib/admin-server";

export async function POST(request: Request) {
  const requestId = crypto.randomUUID().slice(0, 8);
  const auth = await requireAdminContext();

  if (!auth.ok) {
    console.warn("[admin]", {
      route: "/api/admin/cleanup",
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

  const parsed = adminCleanupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid cleanup payload." },
      { status: 400 },
    );
  }

  if (parsed.data.action === "delete_record") {
    const { data, error } = await auth.supabase.rpc("admin_delete_record", {
      p_table: parsed.data.table,
      p_id: parsed.data.id,
    });

    if (error) {
      console.error("[admin]", {
        route: "/api/admin/cleanup",
        requestId,
        errorType: error.code ?? "delete_record_failed",
      });
      return NextResponse.json(
        { error: "Unable to delete the selected record." },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true, deleted: data === true ? 1 : 0 });
  }

  const { data, error } = await auth.supabase.rpc("admin_clear_history", {
    p_scope: parsed.data.scope,
    p_older_than_days: parsed.data.olderThanDays,
  });

  if (error) {
    console.error("[admin]", {
      route: "/api/admin/cleanup",
      requestId,
      errorType: error.code ?? "clear_history_failed",
    });
    return NextResponse.json(
      { error: "Unable to clear historical records." },
      { status: 500 },
    );
  }

  const deletedCount =
    data && typeof data === "object" && "deleted" in data
      ? Number((data as { deleted: number }).deleted)
      : 0;

  return NextResponse.json({ ok: true, deleted: deletedCount });
}
