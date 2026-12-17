import crypto from "node:crypto";
import type { Currency } from "@/types/database";

export type PaymentGatewayName = "feexpay" | "fedapay" | "cinetpay";

export interface GatewayConfigOverrides {
  apiUrl?: string;
  merchantId?: string;
  secretKey?: string;
  apiKey?: string;
  shopId?: string;
  siteId?: string;
  environment?: string;
  customApi?: boolean;
}

export interface CreateCheckoutInput {
  reference: string;
  amount: number;
  currency: Currency;
  paymentMethod: string;
  phoneNumber?: string;
  customerEmail: string;
  customerName: string;
  callbackUrl: string;
  returnUrl: string;
  gatewayOverride?: PaymentGatewayName | "manual";
  configOverrides?: GatewayConfigOverrides;
}

export interface CreateCheckoutOutput {
  gateway: PaymentGatewayName | "manual";
  checkoutUrl?: string;
  providerReference?: string;
  status?: "pending" | "completed" | "failed";
  mode: "live" | "sandbox" | "manual";
}

export interface ParsedWebhookEvent {
  approved: boolean;
  gatewayReference: string | null;
  providerReference?: string | null;
  eventName: string;
  reason?: string | null;
}

export interface FeexPayStatusResult {
  reference: string | null;
  status: "PENDING" | "SUCCESSFUL" | "FAILED" | "UNKNOWN";
  reason: string | null;
  callbackInfo: string | null;
}

const USD_TO_XOF_RATE = 600;

export function isFeexPayConfigured(): boolean {
  return Boolean(
    process.env.FEEXPAY_API_KEY?.trim() && process.env.FEEXPAY_SHOP_ID?.trim()
  );
}

export function getFeexPayEnvironment(): "sandbox" | "live" {
  const envFlag = process.env.FEEXPAY_ENVIRONMENT?.trim().toLowerCase();
  const apiKey = process.env.FEEXPAY_API_KEY?.trim() ?? "";
  if (envFlag === "sandbox" || apiKey.startsWith("test_key_")) {
    return "sandbox";
  }
  return "live";
}

export function getFeexPayBaseUrl(): string {
  return getFeexPayEnvironment() === "sandbox"
    ? "https://sandbox-api.feexpay.me"
    : "https://api-v2.feexpay.me";
}

export function getActivePaymentGateway(): PaymentGatewayName {
  const configured = process.env.PAYMENT_GATEWAY?.trim().toLowerCase();
  if (configured === "feexpay") return "feexpay";
  if (configured === "cinetpay") return "cinetpay";
  if (configured === "fedapay") {
    if (!process.env.FEDAPAY_SECRET_KEY && isFeexPayConfigured()) {
      return "feexpay";
    }
    return "fedapay";
  }

  if (isFeexPayConfigured()) return "feexpay";
  if (process.env.CINETPAY_API_KEY && process.env.CINETPAY_SITE_ID) {
    return "cinetpay";
  }
  return "fedapay";
}

/**
 * Vérifie la signature cryptographique HMAC-SHA256 d'un webhook FeexPay, FedaPay ou CinetPay.
 */
export function verifyWebhookSignature(
  rawBody: string,
  headers: Headers,
  gateway: PaymentGatewayName
): boolean {
  if (gateway === "feexpay") {
    const secret = process.env.FEEXPAY_WEBHOOK_SECRET?.trim();
    if (!secret) {
      return false;
    }

    const timestamp = headers.get("x-feexpay-timestamp") ?? "";
    const deliveryId = headers.get("x-feexpay-delivery-id") ?? "";
    const signatureHeader = headers.get("x-feexpay-signature") ?? "";
    if (!timestamp || !deliveryId || !signatureHeader) return false;

    const tsNum = Number(timestamp);
    if (!Number.isFinite(tsNum)) return false;
    const nowSec = Math.floor(Date.now() / 1000);
    if (Math.abs(nowSec - tsNum) > 300) return false;

    const signedPayload = `${timestamp}.${deliveryId}.${rawBody}`;
    const expectedHex = crypto
      .createHmac("sha256", secret)
      .update(signedPayload)
      .digest("hex")
      .toLowerCase();
    const expectedBuf = Buffer.from(expectedHex, "utf8");

    const signatures = signatureHeader
      .split(",")
      .map((item) => item.trim().replace(/^v1=/, "").toLowerCase())
      .filter(Boolean);

    return signatures.some((sig) => {
      const providedBuf = Buffer.from(sig, "utf8");
      return (
        providedBuf.length === expectedBuf.length &&
        crypto.timingSafeEqual(providedBuf, expectedBuf)
      );
    });
  }

  if (gateway === "fedapay") {
    const secret = process.env.FEDAPAY_WEBHOOK_SECRET;
    if (!secret) {
      return process.env.NODE_ENV !== "production";
    }

    const headerSig = headers.get("x-fedapay-signature") ?? "";
    if (!headerSig) return false;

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

function extractCallbackReference(callbackInfo: unknown): string | null {
  if (typeof callbackInfo === "string") {
    const trimmed = callbackInfo.trim();
    if (!trimmed) return null;
    if (trimmed.startsWith("{")) {
      try {
        const parsed = JSON.parse(trimmed) as { reference?: string };
        return parsed.reference ?? null;
      } catch {
        return trimmed;
      }
    }
    return trimmed;
  }
  if (callbackInfo && typeof callbackInfo === "object") {
    const record = callbackInfo as Record<string, unknown>;
    if (typeof record.reference === "string" && record.reference.trim()) {
      return record.reference.trim();
    }
  }
  return null;
}

export function parsePaymentWebhookPayload(
  payload: Record<string, unknown>,
  gateway: PaymentGatewayName
): ParsedWebhookEvent {
  if (gateway === "feexpay") {
    const status = String(payload.status ?? "").toUpperCase();
    const providerReference =
      typeof payload.reference === "string" && payload.reference.trim()
        ? payload.reference.trim()
        : null;
    const gatewayReference =
      extractCallbackReference(payload.callback_info) ??
      (typeof payload.custom_id === "string" && payload.custom_id.trim()
        ? payload.custom_id.trim()
        : null);

    return {
      approved: status === "SUCCESSFUL",
      gatewayReference,
      providerReference,
      eventName: status || "unknown",
      reason: typeof payload.reason === "string" ? payload.reason : null,
    };
  }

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
 * Interroge directement l'API FeexPay pour vérifier le statut réel d'une transaction.
 */
export async function fetchFeexPayTransactionStatus(
  lookupValue: string,
  options?: { byCallbackInfo?: boolean; apiKey?: string; apiUrl?: string }
): Promise<FeexPayStatusResult> {
  const apiKey = (options?.apiKey || process.env.FEEXPAY_API_KEY || "").trim();
  if (!apiKey) {
    throw new Error("FEEXPAY_API_KEY manquante.");
  }

  const baseUrl =
    options?.apiUrl?.trim().replace(/\/$/, "") || getFeexPayBaseUrl();
  const query = options?.byCallbackInfo ? "?by=callback_info" : "";
  const url = `${baseUrl}/api/transactions/public/single/status/${encodeURIComponent(lookupValue)}${query}`;

  const res = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    return {
      reference: null,
      status: "UNKNOWN",
      reason: `HTTP ${res.status}`,
      callbackInfo: null,
    };
  }

  const data = (await res.json()) as {
    reference?: string;
    status?: string;
    reason?: string;
    callback_info?: unknown;
  };

  const rawStatus = String(data.status ?? "").toUpperCase();
  const normalizedStatus =
    rawStatus === "SUCCESSFUL" || rawStatus === "FAILED" || rawStatus === "PENDING"
      ? rawStatus
      : "UNKNOWN";

  return {
    reference: typeof data.reference === "string" ? data.reference : null,
    status: normalizedStatus,
    reason: typeof data.reason === "string" && data.reason ? data.reason : null,
    callbackInfo: extractCallbackReference(data.callback_info),
  };
}

const BENIN_MOOV_PREFIXES = new Set([
  "45",
  "55",
  "58",
  "60",
  "63",
  "64",
  "65",
  "68",
  "94",
  "95",
  "98",
  "99",
]);

const BENIN_CELTIIS_PREFIXES = new Set([
  "20",
  "21",
  "22",
  "23",
  "24",
  "25",
  "40",
  "41",
  "43",
  "44",
  "47",
  "48",
  "49",
  "92",
  "93",
]);

const TOGO_MOOV_PREFIXES = new Set(["78", "79", "96", "97", "98", "99"]);

const BURKINA_MOOV_PREFIXES = new Set([
  "01",
  "02",
  "03",
  "50",
  "51",
  "52",
  "53",
  "60",
  "61",
  "62",
  "63",
  "70",
  "71",
  "72",
  "73",
]);

export function normalizeFeexPayPhone(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, "");
  // Bénin : format national à 10 chiffres (01 + 8 chiffres) depuis nov. 2024
  if (digits.startsWith("229") && digits.length === 11) {
    return `22901${digits.slice(3)}`;
  }
  return digits;
}

export function detectFeexPayNetwork(
  phoneDigits: string,
  paymentMethod?: string
): string {
  const phone = normalizeFeexPayPhone(phoneDigits);

  if (phone.startsWith("229")) {
    if (paymentMethod === "moov_money") return "MOOV";
    if (paymentMethod === "mtn_momo") return "MTN";
    const local = phone.slice(3);
    const prefix = local.startsWith("01") ? local.slice(2, 4) : local.slice(0, 2);
    if (BENIN_MOOV_PREFIXES.has(prefix)) return "MOOV";
    if (BENIN_CELTIIS_PREFIXES.has(prefix)) return "CELTIIS BJ";
    return "MTN";
  }

  if (phone.startsWith("225")) {
    if (paymentMethod === "wave") return "WAVE CI";
    if (paymentMethod === "moov_money") return "MOOV CI";
    if (paymentMethod === "mtn_momo") return "MTN CI";
    const prefix = phone.slice(3, 5);
    if (prefix === "01") return "MOOV CI";
    if (prefix === "05") return "MTN CI";
    return "ORANGE CI";
  }

  if (phone.startsWith("221")) {
    if (paymentMethod === "wave") return "WAVE SN";
    const prefix = phone.slice(3, 5);
    if (prefix === "76") return "FREE SN";
    return "ORANGE SN";
  }

  if (phone.startsWith("228")) {
    if (paymentMethod === "moov_money") return "MOOV TG";
    const prefix = phone.slice(3, 5);
    return TOGO_MOOV_PREFIXES.has(prefix) ? "MOOV TG" : "TOGOCOM TG";
  }

  if (phone.startsWith("226")) {
    if (paymentMethod === "wave") return "WAVE BF";
    if (paymentMethod === "moov_money") return "MOOV BF";
    const prefix = phone.slice(3, 5);
    return BURKINA_MOOV_PREFIXES.has(prefix) ? "MOOV BF" : "ORANGE BF";
  }

  if (phone.startsWith("223")) {
    const local = phone.slice(3);
    if (
      local.startsWith("6") ||
      local.startsWith("5") ||
      local.startsWith("9") ||
      local.startsWith("89")
    ) {
      return "MOBICASH ML";
    }
    return "ORANGE ML";
  }

  if (phone.startsWith("242")) return "MTN CG";
  if (phone.startsWith("254")) return "MPESA KE";
  if (phone.startsWith("255")) return "VODACOM TZ";
  if (phone.startsWith("233")) {
    const prefix = phone.slice(3, 5);
    if (prefix === "26" || prefix === "27" || prefix === "56" || prefix === "57") {
      return "AIRTEL GH";
    }
    if (prefix === "20" || prefix === "50") return "VODAFONE GH";
    return "MTN GH";
  }

  return "MTN";
}

function buildFeexPayDescription(reference: string): string {
  // FeexPay impose une description de 40 caractères maximum
  const shortRef = reference.replace(/^IZB-/, "").slice(-10);
  return `Recharge IziBooster ${shortRef}`.slice(0, 40);
}

function extractFeexPayErrorMessage(
  payload: {
    code?: string;
    message?: string;
    error?: string;
    reason?: string;
    errors?: Array<{ property?: string; constraints?: string[] }>;
  },
  fallback: string
): string {
  if (payload.code === "CARD_PAYMENT_NOT_AUTHORIZED") {
    return "Le paiement par carte Visa / Mastercard n'est pas encore activé sur ce compte marchand. Veuillez utiliser Mobile Money.";
  }

  const constraint = payload.errors?.[0]?.constraints?.[0];
  if (constraint) {
    return constraint;
  }

  return payload.message || payload.reason || payload.error || fallback;
}

function splitCustomerName(fullName: string): {
  firstName: string;
  lastName: string;
} {
  const cleaned = fullName.trim() || "Client IziBooster";
  const parts = cleaned.split(/\s+/);
  return {
    firstName: parts[0] || "Client",
    lastName: parts.slice(1).join(" ") || "IziBooster",
  };
}

/**
 * Initialise une session de paiement auprès de FeexPay, FedaPay ou CinetPay (ou sandbox local si aucune clé).
 */
export async function createCheckoutSession(
  input: CreateCheckoutInput
): Promise<CreateCheckoutOutput> {
  const gateway = input.gatewayOverride ?? getActivePaymentGateway();
  const overrides = input.configOverrides;

  if (overrides?.customApi || gateway === "manual") {
    const customUrl = overrides?.apiUrl?.trim();
    const customSecret = (overrides?.secretKey || overrides?.apiKey || "").trim();
    const customMerchantId = (
      overrides?.merchantId ||
      overrides?.shopId ||
      overrides?.siteId ||
      ""
    ).trim();

    if (!customUrl || !customSecret) {
      throw new Error(
        "Cette passerelle nécessite une URL API et une clé secrète API valides dans l'administration."
      );
    }

    const res = await fetch(customUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${customSecret}`,
        "X-Api-Key": customSecret,
        ...(customMerchantId ? { "X-Merchant-Id": customMerchantId } : {}),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        reference: input.reference,
        amount: Math.round(input.amount),
        currency: input.currency,
        payment_method: input.paymentMethod,
        merchant_id: customMerchantId || undefined,
        shop_id: customMerchantId || undefined,
        phone_number: input.phoneNumber || undefined,
        customer_email: input.customerEmail,
        customer_name: input.customerName,
        callback_url: input.callbackUrl,
        return_url: input.returnUrl,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      payment_url?: string;
      checkout_url?: string;
      url?: string;
      reference?: string;
      status?: string;
      message?: string;
      error?: string;
      data?: { payment_url?: string; checkout_url?: string; url?: string; reference?: string };
    };

    if (!res.ok) {
      throw new Error(
        data.message ||
          data.error ||
          `Échec initialisation passerelle personnalisée (${res.status})`
      );
    }

    const checkoutUrl =
      data.payment_url ||
      data.checkout_url ||
      data.url ||
      data.data?.payment_url ||
      data.data?.checkout_url ||
      data.data?.url;

    const rawStatus = String(data.status ?? "").toUpperCase();
    return {
      gateway: "feexpay",
      checkoutUrl,
      providerReference: data.reference || data.data?.reference,
      status:
        rawStatus === "SUCCESSFUL" ||
        rawStatus === "COMPLETED" ||
        rawStatus === "APPROVED"
          ? "completed"
          : "pending",
      mode: "live",
    };
  }

  const feexApiKey = (
    overrides?.secretKey ||
    overrides?.apiKey ||
    process.env.FEEXPAY_API_KEY ||
    ""
  ).trim();
  const feexShopId = (
    overrides?.merchantId ||
    overrides?.shopId ||
    process.env.FEEXPAY_SHOP_ID ||
    ""
  ).trim();

  if (gateway === "feexpay" && feexApiKey && feexShopId) {
    const apiKey = feexApiKey;
    const shopId = feexShopId;
    const envFlag = (overrides?.environment || process.env.FEEXPAY_ENVIRONMENT || "")
      .trim()
      .toLowerCase();
    const isSandbox = envFlag === "sandbox" || apiKey.startsWith("test_key_");
    const baseUrl =
      overrides?.apiUrl?.trim().replace(/\/$/, "") ||
      (isSandbox ? "https://sandbox-api.feexpay.me" : "https://api-v2.feexpay.me");
    const mode = isSandbox ? "sandbox" : "live";
    const xofAmount =
      input.currency === "USD"
        ? Math.max(100, Math.round(input.amount * USD_TO_XOF_RATE))
        : Math.max(100, Math.round(input.amount));

    const { firstName, lastName } = splitCustomerName(input.customerName);
    const cleanPhone = normalizeFeexPayPhone(input.phoneNumber ?? "");
    const description = buildFeexPayDescription(input.reference);

    if (input.paymentMethod === "card") {
      const cardRes = await fetch(
        `${baseUrl}/api/transactions/public/requesttopay/init`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            shop: shopId,
            amount: xofAmount,
            currency: "XOF",
            first_name: firstName,
            last_name: lastName,
            email: input.customerEmail,
            ...(cleanPhone ? { phoneNumber: cleanPhone } : {}),
            description,
            callback_info: input.reference,
            return_url: input.returnUrl,
            cancel_url: input.returnUrl,
          }),
        }
      );

      const cardJson = (await cardRes.json().catch(() => ({}))) as {
        code?: string;
        reference?: string;
        status?: string;
        payment_url?: string;
        message?: string;
        error?: string;
        errors?: Array<{ property?: string; constraints?: string[] }>;
      };

      if (!cardRes.ok || !cardJson.payment_url) {
        throw new Error(
          extractFeexPayErrorMessage(
            cardJson,
            `Échec initialisation paiement carte FeexPay (${cardRes.status})`
          )
        );
      }

      return {
        gateway: "feexpay",
        checkoutUrl: cardJson.payment_url,
        providerReference: cardJson.reference,
        status: "pending",
        mode,
      };
    }

    if (!cleanPhone || cleanPhone.length < 8) {
      throw new Error(
        "Numéro Mobile Money invalide (ajoutez l'indicatif pays, ex: 2290197000000)."
      );
    }

    const reseau = detectFeexPayNetwork(cleanPhone, input.paymentMethod);

    const mmRes = await fetch(
      `${baseUrl}/api/transactions/requesttopay/integration`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          shop: shopId,
          amount: xofAmount,
          phoneNumber: cleanPhone,
          reseau,
          first_name: firstName,
          last_name: lastName,
          email: input.customerEmail,
          description,
          callback_info: input.reference,
        }),
      }
    );

    const mmJson = (await mmRes.json().catch(() => ({}))) as {
      code?: string;
      reference?: string;
      status?: string;
      payment_url?: string;
      url?: string;
      message?: string;
      reason?: string;
      error?: string;
      errors?: Array<{ property?: string; constraints?: string[] }>;
    };

    if (!mmRes.ok) {
      throw new Error(
        extractFeexPayErrorMessage(
          mmJson,
          `Échec requête Mobile Money FeexPay (${mmRes.status})`
        )
      );
    }

    const normalized = String(mmJson.status ?? "PENDING").toUpperCase();
    if (normalized === "FAILED") {
      throw new Error(
        extractFeexPayErrorMessage(
          mmJson,
          "Paiement refusé par l'opérateur Mobile Money."
        )
      );
    }

    return {
      gateway: "feexpay",
      checkoutUrl: mmJson.payment_url || mmJson.url,
      providerReference: mmJson.reference,
      status: normalized === "SUCCESSFUL" ? "completed" : "pending",
      mode,
    };
  }

  const fedaSecretKey = (overrides?.secretKey || process.env.FEDAPAY_SECRET_KEY || "").trim();
  if (gateway === "fedapay" && fedaSecretKey) {
    const isSandbox =
      (overrides?.environment || process.env.FEDAPAY_ENVIRONMENT) !== "live";
    const baseUrl =
      overrides?.apiUrl?.trim().replace(/\/$/, "") ||
      (isSandbox
        ? "https://sandbox-api.fedapay.com/v1"
        : "https://api.fedapay.com/v1");

    const createRes = await fetch(`${baseUrl}/transactions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${fedaSecretKey}`,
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
        Authorization: `Bearer ${fedaSecretKey}`,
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

  const cinetApiKey = (
    overrides?.secretKey ||
    overrides?.apiKey ||
    process.env.CINETPAY_API_KEY ||
    ""
  ).trim();
  const cinetSiteId = (
    overrides?.merchantId ||
    overrides?.siteId ||
    process.env.CINETPAY_SITE_ID ||
    ""
  ).trim();
  if (gateway === "cinetpay" && cinetApiKey && cinetSiteId) {
    const cinetUrl =
      overrides?.apiUrl?.trim() || "https://api-checkout.cinetpay.com/v2/payment";
    const res = await fetch(cinetUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        apikey: cinetApiKey,
        site_id: cinetSiteId,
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

  // Mode sandbox local tant qu'aucune clé API FeexPay/FedaPay/CinetPay n'est renseignée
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
