import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import { createAdminClient } from "@/lib/supabase/admin";
import type { PaymentGatewayKind } from "@/types/database";

type GatewayChoice = "feexpay" | "fedapay" | "cinetpay" | "custom";

const VALID_CHOICES = new Set<GatewayChoice>([
  "feexpay",
  "fedapay",
  "cinetpay",
  "custom",
]);

function slugifyCode(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40);
}

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  let body: {
    label?: string;
    code?: string;
    gateway?: GatewayChoice;
    requiresPhone?: boolean;
    apiUrl?: string;
    merchantId?: string;
    secretKey?: string;
    environment?: string;
    sortOrder?: number;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
  }

  const label = body.label?.trim() ?? "";
  const choice: GatewayChoice =
    body.gateway && VALID_CHOICES.has(body.gateway) ? body.gateway : "feexpay";
  const code = slugifyCode(body.code?.trim() || label);
  const apiUrl = body.apiUrl?.trim() ?? "";
  const merchantId = body.merchantId?.trim() ?? "";
  const secretKey = body.secretKey?.trim() ?? "";

  if (label.length < 2 || !code) {
    return NextResponse.json(
      { error: "Le nom du moyen de paiement est requis." },
      { status: 400 }
    );
  }

  if (apiUrl && !/^https?:\/\/.+/i.test(apiUrl)) {
    return NextResponse.json(
      { error: "L'URL API doit commencer par http:// ou https://." },
      { status: 400 }
    );
  }

  if (choice === "custom" && (!apiUrl || !secretKey)) {
    return NextResponse.json(
      {
        error:
          "Pour une passerelle personnalisée, l'URL API et la clé secrète API sont requises.",
      },
      { status: 400 }
    );
  }

  const dbGateway: PaymentGatewayKind = choice === "custom" ? "manual" : choice;

  const config: Record<string, string | boolean> = {};
  if (choice === "custom") config.customApi = true;
  if (apiUrl) config.apiUrl = apiUrl;
  if (merchantId) {
    config.merchantId = merchantId;
    config.shopId = merchantId;
    config.siteId = merchantId;
  }
  if (secretKey) {
    config.secretKey = secretKey;
    config.apiKey = secretKey;
  }
  if (body.environment?.trim()) config.environment = body.environment.trim();

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("payment_methods")
    .insert({
      code,
      label,
      gateway: dbGateway,
      requires_phone: body.requiresPhone ?? true,
      instructions: null,
      config,
      is_active: true,
      sort_order: Number.isFinite(body.sortOrder) ? Number(body.sortOrder) : 50,
    })
    .select("id, code, label, gateway, requires_phone, instructions, is_active, sort_order, created_at")
    .single();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json(
        { error: "Un moyen de paiement avec cet identifiant existe déjà." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Impossible d'enregistrer le moyen de paiement." },
      { status: 500 }
    );
  }

  return NextResponse.json({ method: data }, { status: 201 });
}
