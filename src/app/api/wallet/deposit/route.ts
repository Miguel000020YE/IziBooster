import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  createCheckoutSession,
  getActivePaymentGateway,
  isFeexPayConfigured,
  normalizeFeexPayPhone,
  type GatewayConfigOverrides,
} from "@/lib/payments/gateway";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { Currency } from "@/types/database";

const FALLBACK_ALLOWED_METHODS = new Set([
  "mobile_money",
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
      { error: "Supabase non configuré." },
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
    phoneNumber?: string;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
  }

  const currency: Currency = body.currency === "USD" ? "USD" : "XOF";
  const amount = Number(body.amount ?? 0);
  const paymentMethod = (body.paymentMethod ?? "mobile_money").trim();
  const cleanPhone = normalizeFeexPayPhone(body.phoneNumber ?? "");
  const minAmount = currency === "USD" ? 1 : 500;

  if (!Number.isFinite(amount) || amount < minAmount) {
    return NextResponse.json(
      { error: `Montant minimum : ${minAmount} ${currency}.` },
      { status: 400 }
    );
  }

  const admin = createAdminClient();

  let dbMethod: {
    code: string;
    label: string;
    gateway: "feexpay" | "fedapay" | "cinetpay" | "manual";
    requires_phone: boolean;
    instructions: string | null;
    config: unknown;
  } | null = null;

  try {
    const { data, error } = await admin
      .from("payment_methods")
      .select("code, label, gateway, requires_phone, instructions, config")
      .eq("code", paymentMethod)
      .eq("is_active", true)
      .maybeSingle();

    if (!error && data) {
      dbMethod = data;
    } else if (!error && !data && !FALLBACK_ALLOWED_METHODS.has(paymentMethod)) {
      return NextResponse.json(
        { error: "Méthode de paiement non supportée ou inactive." },
        { status: 400 }
      );
    }
  } catch {
    // Fallback si table payment_methods pas encore migrée
  }

  if (!dbMethod && !FALLBACK_ALLOWED_METHODS.has(paymentMethod)) {
    return NextResponse.json(
      { error: "Méthode de paiement non supportée." },
      { status: 400 }
    );
  }

  const configOverrides = (dbMethod?.config ?? undefined) as
    | GatewayConfigOverrides
    | undefined;
  const effectiveGateway = dbMethod?.gateway ?? getActivePaymentGateway();
  const isCustomApi =
    Boolean(configOverrides?.customApi) ||
    (effectiveGateway === "manual" &&
      Boolean(configOverrides?.apiUrl && (configOverrides?.secretKey || configOverrides?.apiKey)));

  const requiresPhone = dbMethod ? dbMethod.requires_phone : paymentMethod !== "card";

  const feexSecret = (configOverrides?.secretKey || configOverrides?.apiKey || "").trim();
  const feexShop = (configOverrides?.merchantId || configOverrides?.shopId || "").trim();
  const feexPayReady =
    effectiveGateway === "feexpay" &&
    (Boolean(feexSecret && feexShop) || isFeexPayConfigured());

  const gatewayConfigured =
    isCustomApi ||
    feexPayReady ||
    (effectiveGateway === "fedapay" &&
      Boolean(configOverrides?.secretKey || process.env.FEDAPAY_SECRET_KEY)) ||
    (effectiveGateway === "cinetpay" &&
      Boolean(
        ((configOverrides?.secretKey || configOverrides?.apiKey) &&
          (configOverrides?.merchantId || configOverrides?.siteId)) ||
          (process.env.CINETPAY_API_KEY && process.env.CINETPAY_SITE_ID)
      ));

  if (
    feexPayReady &&
    requiresPhone &&
    paymentMethod !== "card" &&
    (cleanPhone.length < 8 || cleanPhone.length > 15)
  ) {
    return NextResponse.json(
      {
        error:
          "Veuillez entrer un numéro Mobile Money valide avec l'indicatif pays (ex: 2290197000000).",
      },
      { status: 400 }
    );
  }

  const gatewayReference = `IZB-${Date.now()}-${crypto
    .randomBytes(4)
    .toString("hex")
    .toUpperCase()}`;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, email")
    .eq("id", user.id)
    .single();

  const { error: insertError } = await admin.from("transactions").insert({
    user_id: user.id,
    type: "deposit",
    amount,
    currency,
    payment_method: paymentMethod,
    payment_gateway: isCustomApi ? "custom_api" : effectiveGateway,
    gateway_reference: gatewayReference,
    status: "pending",
    metadata: {
      initiated_by: user.id,
      ...(cleanPhone ? { phone_number: cleanPhone } : {}),
    },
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
      phoneNumber: cleanPhone || undefined,
      customerEmail: profile?.email || user.email || "client@izibooster.com",
      customerName: profile?.full_name || "Client IziBooster",
      callbackUrl: `${appUrl}/api/webhooks/payment`,
      returnUrl: `${appUrl}/wallet`,
      gatewayOverride: effectiveGateway,
      configOverrides: isCustomApi
        ? { ...configOverrides, customApi: true }
        : configOverrides,
    });

    if (checkout.providerReference) {
      await admin
        .from("transactions")
        .update({
          metadata: {
            initiated_by: user.id,
            ...(cleanPhone ? { phone_number: cleanPhone } : {}),
            feexpay_reference: checkout.providerReference,
          },
        })
        .eq("gateway_reference", gatewayReference);
    }

    if (checkout.status === "completed") {
      await admin.rpc("credit_wallet_from_deposit", {
        p_gateway_reference: gatewayReference,
        p_commission_rate: 0.07,
      });

      return NextResponse.json({
        reference: gatewayReference,
        providerReference: checkout.providerReference,
        checkoutUrl: checkout.checkoutUrl,
        status: "completed",
        gateway: checkout.gateway,
        gatewayConfigured,
        mode: checkout.mode,
      });
    }

    return NextResponse.json({
      reference: gatewayReference,
      providerReference: checkout.providerReference,
      checkoutUrl: checkout.checkoutUrl,
      status: checkout.status ?? "pending",
      gateway: checkout.gateway,
      gatewayConfigured,
      mode: checkout.mode,
    });
  } catch (err) {
    await admin
      .from("transactions")
      .update({
        status: "failed",
        metadata: {
          initiated_by: user.id,
          error: err instanceof Error ? err.message : "checkout_failed",
        },
      })
      .eq("gateway_reference", gatewayReference)
      .eq("status", "pending");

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
