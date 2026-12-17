import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import { createAdminClient } from "@/lib/supabase/admin";
import type { PaymentGatewayKind } from "@/types/database";

const VALID_GATEWAYS = new Set<PaymentGatewayKind>([
  "feexpay",
  "fedapay",
  "cinetpay",
  "manual",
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
    gateway?: PaymentGatewayKind;
    requiresPhone?: boolean;
    instructions?: string;
    apiKey?: string;
    shopId?: string;
    secretKey?: string;
    siteId?: string;
    environment?: string;
    sortOrder?: number;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
  }

  const label = body.label?.trim() ?? "";
  const gateway = body.gateway ?? "manual";
  const code = slugifyCode(body.code?.trim() || label);

  if (label.length < 2 || !code) {
    return NextResponse.json(
      { error: "Le nom du moyen de paiement est requis." },
      { status: 400 }
    );
  }

  if (!VALID_GATEWAYS.has(gateway)) {
    return NextResponse.json(
      { error: "Passerelle de paiement invalide." },
      { status: 400 }
    );
  }

  const config: Record<string, string> = {};
  if (body.apiKey?.trim()) config.apiKey = body.apiKey.trim();
  if (body.shopId?.trim()) config.shopId = body.shopId.trim();
  if (body.secretKey?.trim()) config.secretKey = body.secretKey.trim();
  if (body.siteId?.trim()) config.siteId = body.siteId.trim();
  if (body.environment?.trim()) config.environment = body.environment.trim();

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("payment_methods")
    .insert({
      code,
      label,
      gateway,
      requires_phone: body.requiresPhone ?? gateway !== "manual",
      instructions: body.instructions?.trim() || null,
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
