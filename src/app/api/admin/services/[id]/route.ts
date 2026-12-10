import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/types/database";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  let body: {
    saleRateXof?: number;
    saleRateUsd?: number;
    isActive?: boolean;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
  }

  const updates: Database["public"]["Tables"]["services"]["Update"] = {};
  if (typeof body.saleRateXof === "number" && body.saleRateXof > 0) {
    updates.sale_rate_xof = body.saleRateXof;
  }
  if (typeof body.saleRateUsd === "number" && body.saleRateUsd > 0) {
    updates.sale_rate_usd = body.saleRateUsd;
  }
  if (typeof body.isActive === "boolean") {
    updates.is_active = body.isActive;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "Aucune modification valide." },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("services")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json(
      { error: "Erreur mise à jour du service." },
      { status: 500 }
    );
  }

  return NextResponse.json({ service: data });
}
