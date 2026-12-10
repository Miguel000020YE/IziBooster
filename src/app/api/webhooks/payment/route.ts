import { NextResponse } from "next/server";
import {
  getActivePaymentGateway,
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

  const isValidSignature = verifyWebhookSignature(
    rawBody,
    request.headers,
    gateway
  );

  if (!isValidSignature) {
    return NextResponse.json(
      { error: "Signature webhook invalide." },
      { status: 401 }
    );
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Payload JSON invalide." }, { status: 400 });
  }

  const parsed = parsePaymentWebhookPayload(payload, gateway);

  if (!parsed.gatewayReference) {
    return NextResponse.json(
      { error: "Référence de transaction manquante." },
      { status: 400 }
    );
  }

  const admin = createAdminClient();

  if (!parsed.approved) {
    await admin
      .from("transactions")
      .update({ status: "failed", metadata: { event: parsed.eventName } })
      .eq("gateway_reference", parsed.gatewayReference)
      .eq("status", "pending");

    return NextResponse.json({
      received: true,
      processed: false,
      event: parsed.eventName,
    });
  }

  const { data, error } = await admin.rpc("credit_wallet_from_deposit", {
    p_gateway_reference: parsed.gatewayReference,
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
