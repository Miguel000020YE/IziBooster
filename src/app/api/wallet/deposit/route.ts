import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  createCheckoutSession,
  getActivePaymentGateway,
} from "@/lib/payments/gateway";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { Currency } from "@/types/database";

const ALLOWED_METHODS = new Set([
  "wave",
  "orange_money",
  "mtn_momo",
  "moov_money",
  "card",
  "crypto",
]);

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase non configuré dans .env.local." },
      { status: 503 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "Authentification requise." },
      { status: 401 }
    );
  }

  let body: {
    amount?: number;
    currency?: Currency;
    paymentMethod?: string;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
  }

  const currency: Currency = body.currency === "USD" ? "USD" : "XOF";
  const amount = Number(body.amount ?? 0);
  const paymentMethod = body.paymentMethod ?? "wave";
  const minAmount = currency === "USD" ? 1 : 500;

  if (!Number.isFinite(amount) || amount < minAmount) {
    return NextResponse.json(
      { error: `Montant minimum : ${minAmount} ${currency}.` },
      { status: 400 }
    );
  }

  if (!ALLOWED_METHODS.has(paymentMethod)) {
    return NextResponse.json(
      { error: "Méthode de paiement non supportée." },
      { status: 400 }
    );
  }

  const gateway = getActivePaymentGateway();
  const gatewayReference = `IZB-${Date.now()}-${crypto
    .randomBytes(4)
    .toString("hex")
    .toUpperCase()}`;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, email")
    .eq("id", user.id)
    .single();

  const admin = createAdminClient();
  const { error: insertError } = await admin.from("transactions").insert({
    user_id: user.id,
    type: "deposit",
    amount,
    currency,
    payment_method: paymentMethod,
    payment_gateway: gateway,
    gateway_reference: gatewayReference,
    status: "pending",
    metadata: { initiated_by: user.id },
  });

  if (insertError) {
    return NextResponse.json(
      { error: "Impossible d'initialiser la transaction." },
      { status: 500 }
    );
  }

  try {
    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;

    const checkout = await createCheckoutSession({
      reference: gatewayReference,
      amount,
      currency,
      paymentMethod,
      customerEmail: profile?.email || user.email || "client@izibooster.com",
      customerName: profile?.full_name || "Client IziBooster",
      callbackUrl: `${appUrl}/api/webhooks/payment`,
      returnUrl: `${appUrl}/dashboard`,
    });

    return NextResponse.json({
      reference: gatewayReference,
      checkoutUrl: checkout.checkoutUrl,
      gateway: checkout.gateway,
      mode: checkout.mode,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Erreur lors de la création de la session de paiement.",
      },
      { status: 502 }
    );
  }
}
