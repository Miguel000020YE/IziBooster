import { NextResponse } from "next/server";
import { computeOrderPrice } from "@/lib/format";
import { isPlaceholderProviderKey, SmmClient } from "@/lib/smm/client";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { Currency } from "@/types/database";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ orders: [] });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("orders")
    .select(
      "id, service_id, external_order_id, target_url, quantity, amount_charged, currency, status, start_count, remains, refill_status, created_at, updated_at, services(name, platform, category, refill_available)"
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json(
      { error: "Impossible de charger les commandes." },
      { status: 500 }
    );
  }

  return NextResponse.json({ orders: data ?? [] });
}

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
      { error: "Veuillez vous connecter pour finaliser votre commande." },
      { status: 401 }
    );
  }

  let body: {
    serviceId?: string;
    targetUrl?: string;
    quantity?: number;
    currency?: Currency;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
  }

  const serviceId = body.serviceId?.trim();
  const targetUrl = body.targetUrl?.trim() ?? "";
  const quantity = Number.parseInt(String(body.quantity ?? 0), 10);
  const currency: Currency = body.currency === "USD" ? "USD" : "XOF";

  if (!serviceId || !targetUrl) {
    return NextResponse.json(
      { error: "Service et lien cible obligatoires." },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data: service, error: serviceError } = await admin
    .from("services")
    .select("*, smm_providers(api_url, api_key, is_active)")
    .eq("id", serviceId)
    .eq("is_active", true)
    .single();

  if (serviceError || !service) {
    return NextResponse.json(
      { error: "Service introuvable ou inactif." },
      { status: 404 }
    );
  }

  if (
    !Number.isFinite(quantity) ||
    quantity < service.min_quantity ||
    quantity > service.max_quantity
  ) {
    return NextResponse.json(
      {
        error: `Quantité invalide (min ${service.min_quantity}, max ${service.max_quantity}).`,
      },
      { status: 400 }
    );
  }

  if (service.link_regex) {
    try {
      const regex = new RegExp(service.link_regex, "i");
      if (!regex.test(targetUrl)) {
        return NextResponse.json(
          { error: "Le format du lien ne correspond pas à la plateforme sélectionnée." },
          { status: 400 }
        );
      }
    } catch {
      // Regex fournisseur invalide ignorée
    }
  }

  const rate =
    currency === "USD"
      ? Number(service.sale_rate_usd)
      : Number(service.sale_rate_xof);
  const amountCharged = computeOrderPrice(quantity, rate, currency);

  const { data: debitResult, error: debitError } = await admin.rpc(
    "place_order_debit",
    {
      p_user_id: user.id,
      p_service_id: service.id,
      p_target_url: targetUrl,
      p_quantity: quantity,
      p_amount: amountCharged,
      p_currency: currency,
    }
  );

  const debitObj = debitResult as {
    ok?: boolean;
    reason?: string;
    order_id?: string;
  } | null;

  if (debitError || !debitObj?.ok || !debitObj.order_id) {
    const isInsufficient = debitObj?.reason === "insufficient_balance";
    return NextResponse.json(
      {
        error: isInsufficient
          ? "Solde insuffisant. Veuillez recharger votre portefeuille."
          : "Impossible de créer la commande.",
        code: debitObj?.reason ?? "order_debit_failed",
      },
      { status: isInsufficient ? 402 : 400 }
    );
  }

  const orderId = debitObj.order_id;
  const provider = Array.isArray(service.smm_providers)
    ? service.smm_providers[0]
    : service.smm_providers;

  if (
    provider &&
    provider.is_active &&
    !isPlaceholderProviderKey(provider.api_key)
  ) {
    try {
      const smm = new SmmClient({
        apiUrl: provider.api_url,
        apiKey: provider.api_key,
      });
      const smmResult = await smm.addOrder(
        service.provider_service_id,
        targetUrl,
        quantity
      );

      await admin
        .from("orders")
        .update({
          external_order_id: smmResult.order,
          status: "processing",
        })
        .eq("id", orderId);

      return NextResponse.json({
        ok: true,
        orderId,
        externalOrderId: smmResult.order,
        status: "processing",
        amountCharged,
        currency,
      });
    } catch (smmError) {
      // Remboursement automatique immédiat si le grossiste rejette la commande
      await admin.rpc("sync_order_status_with_refund", {
        p_order_id: orderId,
        p_new_status: "canceled",
        p_start_count: 0,
        p_remains: quantity,
      });

      return NextResponse.json(
        {
          error:
            smmError instanceof Error
              ? `Commande annulée et remboursée : ${smmError.message}`
              : "Erreur fournisseur SMM : commande remboursée.",
        },
        { status: 502 }
      );
    }
  }

  // Mode sandbox fournisseur tant que la clé API grossiste est un placeholder
  const sandboxExternalId = `SIM-${Date.now().toString().slice(-6)}`;
  await admin
    .from("orders")
    .update({
      external_order_id: sandboxExternalId,
      status: "processing",
    })
    .eq("id", orderId);

  return NextResponse.json({
    ok: true,
    orderId,
    externalOrderId: sandboxExternalId,
    status: "processing",
    amountCharged,
    currency,
    sandbox: true,
  });
}
