import { NextResponse } from "next/server";
import {
  fetchFeexPayTransactionStatus,
  getActivePaymentGateway,
  isFeexPayConfigured,
  parsePaymentWebhookPayload,
  verifyWebhookSignature,
} from "@/lib/payments/gateway";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase non configuré." },
      { status: 503 }
    );
  }

  const rawBody = await request.text();
  const gateway = getActivePaymentGateway();

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Payload JSON invalide." }, { status: 400 });
  }

  const parsed = parsePaymentWebhookPayload(payload, gateway);

  let isVerified = verifyWebhookSignature(rawBody, request.headers, gateway);

  // Si FEEXPAY_WEBHOOK_SECRET n'est pas encore configuré, vérifier directement auprès de l'API FeexPay
  if (
    !isVerified &&
    gateway === "feexpay" &&
    !process.env.FEEXPAY_WEBHOOK_SECRET?.trim() &&
    isFeexPayConfigured()
  ) {
    const lookup = parsed.providerReference || parsed.gatewayReference;
    if (lookup) {
      const remote = await fetchFeexPayTransactionStatus(lookup, {
        byCallbackInfo: !parsed.providerReference,
      });
      if (
        (parsed.approved && remote.status === "SUCCESSFUL") ||
        (!parsed.approved && remote.status === "FAILED")
      ) {
        isVerified = true;
      }
    }
  }

  if (!isVerified) {
    return NextResponse.json(
      { error: "Signature webhook invalide." },
      { status: 401 }
    );
  }

  const admin = createAdminClient();
  let gatewayReference = parsed.gatewayReference;

  if (!gatewayReference && parsed.providerReference) {
    const { data: matchedTx } = await admin
      .from("transactions")
      .select("gateway_reference")
      .contains("metadata", { feexpay_reference: parsed.providerReference })
      .limit(1)
      .maybeSingle();

    gatewayReference = matchedTx?.gateway_reference ?? null;
  }

  if (!gatewayReference) {
    return NextResponse.json(
      { error: "Référence de transaction manquante." },
      { status: 400 }
    );
  }

  if (!parsed.approved) {
    await admin
      .from("transactions")
      .update({
        status: "failed",
        metadata: {
          event: parsed.eventName,
          ...(parsed.reason ? { reason: parsed.reason } : {}),
          ...(parsed.providerReference
            ? { feexpay_reference: parsed.providerReference }
            : {}),
        },
      })
      .eq("gateway_reference", gatewayReference)
      .eq("status", "pending");

    return NextResponse.json({
      received: true,
      processed: false,
      event: parsed.eventName,
    });
  }

  const { data, error } = await admin.rpc("credit_wallet_from_deposit", {
    p_gateway_reference: gatewayReference,
    p_commission_rate: 0.07,
  });

  if (error) {
    return NextResponse.json(
      { error: "Erreur lors du crédit atomique du portefeuille." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    received: true,
    processed: true,
    result: data,
  });
}
