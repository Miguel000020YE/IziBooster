import crypto from "node:crypto";
import type { Currency } from "@/types/database";

export type PaymentGatewayName = "fedapay" | "cinetpay";

export interface CreateCheckoutInput {
  reference: string;
  amount: number;
  currency: Currency;
  paymentMethod: string;
  customerEmail: string;
  customerName: string;
  callbackUrl: string;
  returnUrl: string;
}

export interface CreateCheckoutOutput {
  gateway: PaymentGatewayName;
  checkoutUrl: string;
  mode: "live" | "sandbox";
}

export interface ParsedWebhookEvent {
  approved: boolean;
  gatewayReference: string | null;
  eventName: string;
}

export function getActivePaymentGateway(): PaymentGatewayName {
  return process.env.PAYMENT_GATEWAY === "cinetpay" ? "cinetpay" : "fedapay";
}

/**
 * Vérifie la signature cryptographique HMAC-SHA256 d'un webhook FedaPay ou CinetPay.
 */
export function verifyWebhookSignature(
  rawBody: string,
  headers: Headers,
  gateway: PaymentGatewayName
): boolean {
  if (gateway === "fedapay") {
    const secret = process.env.FEDAPAY_WEBHOOK_SECRET;
    if (!secret) {
      return process.env.NODE_ENV !== "production";
    }

    const headerSig = headers.get("x-fedapay-signature") ?? "";
    if (!headerSig) return false;

    // FedaPay peut envoyer "t=...,s=..." ou directement la signature hexadécimale
    const parts = Object.fromEntries(
      headerSig.split(",").map((part) => {
        const [k, v] = part.trim().split("=");
        return [k, v ?? ""];
      })
    );
    const providedHex = parts.s || headerSig.trim();
    const signedPayload = parts.t ? `${parts.t}.${rawBody}` : rawBody;

    const expectedHex = crypto
      .createHmac("sha256", secret)
      .update(signedPayload)
      .digest("hex");

    const a = Buffer.from(providedHex, "utf8");
    const b = Buffer.from(expectedHex, "utf8");
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }

  // CinetPay HMAC verification
  const secret = process.env.CINETPAY_SECRET_KEY;
  if (!secret) {
    return process.env.NODE_ENV !== "production";
  }

  const providedToken = headers.get("x-token") ?? "";
  if (!providedToken) return false;

  const expectedToken = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");

  const a = Buffer.from(providedToken, "utf8");
  const b = Buffer.from(expectedToken, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function parsePaymentWebhookPayload(
  payload: Record<string, unknown>,
  gateway: PaymentGatewayName
): ParsedWebhookEvent {
  if (gateway === "fedapay") {
    const eventName = String(payload.name ?? payload.event ?? "");
    const entity = (payload.entity as Record<string, unknown> | undefined) ?? payload;
    const customMeta =
      (entity.custom_metadata as Record<string, unknown> | undefined) ?? {};

    const gatewayReference =
      (customMeta.reference as string | undefined) ??
      (entity.reference as string | undefined) ??
      (payload.gateway_reference as string | undefined) ??
      null;

    const status = String(entity.status ?? "").toLowerCase();
    const approved =
      eventName === "transaction.approved" || status === "approved";

    return {
      approved,
      gatewayReference,
      eventName: eventName || status || "unknown",
    };
  }

  const status = String(payload.cpm_result ?? payload.status ?? "").toUpperCase();
  const gatewayReference =
    (payload.cpm_trans_id as string | undefined) ??
    (payload.gateway_reference as string | undefined) ??
    null;

  return {
    approved: status === "00" || status === "ACCEPTED",
    gatewayReference,
    eventName: status || "unknown",
  };
}

/**
 * Initialise une session de paiement auprès de FedaPay ou CinetPay (ou sandbox si non configuré).
 */
export async function createCheckoutSession(
  input: CreateCheckoutInput
): Promise<CreateCheckoutOutput> {
  const gateway = getActivePaymentGateway();

  if (gateway === "fedapay" && process.env.FEDAPAY_SECRET_KEY) {
    const isSandbox = process.env.FEDAPAY_ENVIRONMENT !== "live";
    const baseUrl = isSandbox
      ? "https://sandbox-api.fedapay.com/v1"
      : "https://api.fedapay.com/v1";

    const createRes = await fetch(`${baseUrl}/transactions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.FEDAPAY_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        description: `Recharge portefeuille IziBooster (${input.reference})`,
        amount: Math.round(input.amount),
        currency: { iso: input.currency },
        callback_url: input.returnUrl,
        custom_metadata: {
          reference: input.reference,
          payment_method: input.paymentMethod,
        },
        customer: {
          email: input.customerEmail,
          firstname: input.customerName || "Client",
        },
      }),
    });

    if (!createRes.ok) {
      throw new Error(`Échec création transaction FedaPay (${createRes.status})`);
    }

    const createdJson = (await createRes.json()) as {
      "v1/transaction"?: { id: number };
      id?: number;
    };
    const txId = createdJson["v1/transaction"]?.id ?? createdJson.id;

    const tokenRes = await fetch(`${baseUrl}/transactions/${txId}/token`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.FEDAPAY_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
    });

    if (!tokenRes.ok) {
      throw new Error(`Échec génération lien FedaPay (${tokenRes.status})`);
    }

    const tokenJson = (await tokenRes.json()) as { url?: string };
    if (!tokenJson.url) {
      throw new Error("URL de paiement FedaPay absente.");
    }

    return {
      gateway: "fedapay",
      checkoutUrl: tokenJson.url,
      mode: isSandbox ? "sandbox" : "live",
    };
  }

  if (
    gateway === "cinetpay" &&
    process.env.CINETPAY_API_KEY &&
    process.env.CINETPAY_SITE_ID
  ) {
    const res = await fetch("https://api-checkout.cinetpay.com/v2/payment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        apikey: process.env.CINETPAY_API_KEY,
        site_id: process.env.CINETPAY_SITE_ID,
        transaction_id: input.reference,
        amount: Math.round(input.amount),
        currency: input.currency,
        description: `Recharge IziBooster (${input.reference})`,
        notify_url: input.callbackUrl,
        return_url: input.returnUrl,
        channels: "MOBILE_MONEY",
        customer_name: input.customerName || "Client",
        customer_email: input.customerEmail,
      }),
    });

    const data = (await res.json()) as {
      code?: string;
      data?: { payment_url?: string };
      message?: string;
    };

    if (!res.ok || data.code !== "201" || !data.data?.payment_url) {
      throw new Error(data.message || "Erreur création session CinetPay");
    }

    return {
      gateway: "cinetpay",
      checkoutUrl: data.data.payment_url,
      mode: "live",
    };
  }

  // Mode sandbox local tant que les clés API FedaPay/CinetPay ne sont pas renseignées
  const sandboxUrl = new URL("/dashboard", input.returnUrl);
  sandboxUrl.searchParams.set("sandbox_ref", input.reference);
  sandboxUrl.searchParams.set("amount", String(input.amount));
  sandboxUrl.searchParams.set("currency", input.currency);
  sandboxUrl.searchParams.set("method", input.paymentMethod);

  return {
    gateway,
    checkoutUrl: sandboxUrl.toString(),
    mode: "sandbox",
  };
}
