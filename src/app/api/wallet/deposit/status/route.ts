import { NextResponse } from "next/server";
import {
  fetchFeexPayTransactionStatus,
  isFeexPayConfigured,
  type GatewayConfigOverrides,
} from "@/lib/payments/gateway";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase non configuré." },
      { status: 503 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const reference = searchParams.get("reference")?.trim();

  if (!reference) {
    return NextResponse.json({ error: "Référence manquante." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: tx } = await admin
    .from("transactions")
    .select(
      "id, user_id, status, payment_method, payment_gateway, gateway_reference, metadata"
    )
    .eq("gateway_reference", reference)
    .eq("user_id", user.id)
    .single();

  if (!tx) {
    return NextResponse.json(
      { error: "Transaction introuvable." },
      { status: 404 }
    );
  }

  if (tx.status === "completed") {
    return NextResponse.json({ status: "completed", credited: true });
  }

  const meta = (tx.metadata as Record<string, unknown> | null) ?? {};
  if (tx.status === "failed") {
    return NextResponse.json({
      status: "failed",
      reason: typeof meta.reason === "string" ? meta.reason : null,
    });
  }

  let customKey: string | undefined;
  let customUrl: string | undefined;
  if (tx.payment_method) {
    const { data: pm } = await admin
      .from("payment_methods")
      .select("config")
      .eq("code", tx.payment_method)
      .maybeSingle();
    const cfg = (pm?.config ?? undefined) as GatewayConfigOverrides | undefined;
    customKey = (cfg?.secretKey || cfg?.apiKey || "").trim() || undefined;
    customUrl = cfg?.apiUrl?.trim() || undefined;
  }

  if (tx.payment_gateway === "feexpay" && (customKey || isFeexPayConfigured())) {
    const feexpayRef =
      typeof meta.feexpay_reference === "string" ? meta.feexpay_reference : null;

    const remote = feexpayRef
      ? await fetchFeexPayTransactionStatus(feexpayRef, {
          apiKey: customKey,
          apiUrl: customUrl,
        })
      : await fetchFeexPayTransactionStatus(reference, {
          byCallbackInfo: true,
          apiKey: customKey,
          apiUrl: customUrl,
        });

    if (remote.status === "SUCCESSFUL") {
      const { error: creditError } = await admin.rpc(
        "credit_wallet_from_deposit",
        {
          p_gateway_reference: reference,
          p_commission_rate: 0.07,
        }
      );

      if (!creditError) {
        return NextResponse.json({ status: "completed", credited: true });
      }
    }

    if (remote.status === "FAILED") {
      await admin
        .from("transactions")
        .update({
          status: "failed",
          metadata: {
            ...meta,
            reason: remote.reason ?? "FAILED",
          },
        })
        .eq("id", tx.id)
        .eq("status", "pending");

      return NextResponse.json({
        status: "failed",
        reason: remote.reason,
      });
    }
  }

  return NextResponse.json({ status: "pending" });
}
