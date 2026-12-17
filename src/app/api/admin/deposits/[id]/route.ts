import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import { createAdminClient } from "@/lib/supabase/admin";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  let body: { action?: "approve" | "reject" };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: tx } = await admin
    .from("transactions")
    .select("id, gateway_reference, status, type")
    .eq("id", id)
    .single();

  if (!tx || tx.type !== "deposit") {
    return NextResponse.json(
      { error: "Dépôt introuvable." },
      { status: 404 }
    );
  }

  if (tx.status !== "pending") {
    return NextResponse.json(
      { error: "Cette transaction a déjà été traitée." },
      { status: 400 }
    );
  }

  if (body.action === "approve" && tx.gateway_reference) {
    const { error } = await admin.rpc("credit_wallet_from_deposit", {
      p_gateway_reference: tx.gateway_reference,
      p_commission_rate: 0.07,
    });
    if (error) {
      return NextResponse.json(
        { error: "Impossible de créditer le portefeuille." },
        { status: 500 }
      );
    }
    return NextResponse.json({ ok: true, status: "completed" });
  }

  if (body.action === "reject") {
    const { error } = await admin
      .from("transactions")
      .update({ status: "failed" })
      .eq("id", id)
      .eq("status", "pending");
    if (error) {
      return NextResponse.json(
        { error: "Impossible de rejeter la transaction." },
        { status: 500 }
      );
    }
    return NextResponse.json({ ok: true, status: "failed" });
  }

  return NextResponse.json({ error: "Action invalide." }, { status: 400 });
}
