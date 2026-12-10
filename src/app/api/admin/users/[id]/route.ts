import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import { createAdminClient } from "@/lib/supabase/admin";
import type { UserRole } from "@/types/database";

const VALID_ROLES = new Set<UserRole>(["customer", "reseller", "admin"]);

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  let body: { role?: UserRole };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
  }

  if (!body.role || !VALID_ROLES.has(body.role)) {
    return NextResponse.json({ error: "Rôle invalide." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("profiles")
    .update({ role: body.role })
    .eq("id", id)
    .select("id, email, full_name, role, balance_xof, balance_usd, created_at")
    .single();

  if (error) {
    return NextResponse.json(
      { error: "Impossible de modifier le rôle." },
      { status: 500 }
    );
  }

  return NextResponse.json({ profile: data });
}
