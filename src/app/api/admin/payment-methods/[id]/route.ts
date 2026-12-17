import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database, PaymentGatewayKind } from "@/types/database";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;

  let body: {
    label?: string;
    gateway?: PaymentGatewayKind;
    requiresPhone?: boolean;
    instructions?: string | null;
    isActive?: boolean;
    sortOrder?: number;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
  }

  const updates: Database["public"]["Tables"]["payment_methods"]["Update"] = {};
  if (typeof body.label === "string" && body.label.trim()) {
    updates.label = body.label.trim();
  }
  if (body.gateway) updates.gateway = body.gateway;
  if (typeof body.requiresPhone === "boolean") {
    updates.requires_phone = body.requiresPhone;
  }
  if (body.instructions !== undefined) {
    updates.instructions = body.instructions?.trim() || null;
  }
  if (typeof body.isActive === "boolean") {
    updates.is_active = body.isActive;
  }
  if (Number.isFinite(body.sortOrder)) {
    updates.sort_order = Number(body.sortOrder);
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("payment_methods")
    .update(updates)
    .eq("id", id)
    .select("id, code, label, gateway, requires_phone, instructions, is_active, sort_order")
    .single();

  if (error) {
    return NextResponse.json(
      { error: "Impossible de mettre à jour le moyen de paiement." },
      { status: 500 }
    );
  }

  return NextResponse.json({ method: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const admin = createAdminClient();
  const { error } = await admin.from("payment_methods").delete().eq("id", id);

  if (error) {
    return NextResponse.json(
      { error: "Impossible de supprimer ce moyen de paiement." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
