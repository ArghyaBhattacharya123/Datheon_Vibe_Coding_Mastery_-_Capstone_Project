import { NextResponse } from "next/server";
import { requireAdminContext } from "@/lib/admin-server";

export async function GET() {
  const requestId = crypto.randomUUID().slice(0, 8);
  const auth = await requireAdminContext();

  if (!auth.ok) {
    console.warn("[admin]", {
      route: "/api/admin/overview",
      requestId,
      status: auth.status,
      errorType: "unauthorized",
    });
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { data, error } = await auth.supabase.rpc("admin_get_dashboard");

  if (error || !data) {
    console.error("[admin]", {
      route: "/api/admin/overview",
      requestId,
      errorType: error?.code ?? "rpc_failed",
    });
    return NextResponse.json(
      { error: "Unable to load administrator dashboard metrics." },
      { status: 500 },
    );
  }

  return NextResponse.json({ data });
}
