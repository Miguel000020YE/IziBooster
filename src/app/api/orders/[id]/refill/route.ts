import { NextResponse } from "next/server";
import { isPlaceholderProviderKey, SmmClient } from "@/lib/smm/client";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase non configuré." },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: order, error } = await admin
    .from("orders")
    .select(
      "id, user_id, external_order_id, status, refill_status, services(refill_available, smm_providers(api_url, api_key))"
    )
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (error || !order) {
    return NextResponse.json(
      { error: "Commande introuvable." },
      { status: 404 }
    );
  }

  const serviceInfo = Array.isArray(order.services)
    ? order.services[0]
    : order.services;

  if (!serviceInfo?.refill_available) {
    return NextResponse.json(
      { error: "La garantie Refill n'est pas disponible sur ce service." },
      { status: 400 }
    );
  }

  if (order.status !== "completed" && order.status !== "partial") {
    return NextResponse.json(
      { error: "Le Refill est disponible uniquement après livraison." },
      { status: 400 }
    );
  }

  if (order.refill_status === "requested") {
    return NextResponse.json(
      { error: "Une demande de Refill est déjà en cours." },
      { status: 409 }
    );
  }

  const provider = Array.isArray(serviceInfo.smm_providers)
    ? serviceInfo.smm_providers[0]
    : serviceInfo.smm_providers;

  if (
    order.external_order_id &&
    provider &&
    !isPlaceholderProviderKey(provider.api_key)
  ) {
    try {
      const smm = new SmmClient({
        apiUrl: provider.api_url,
        apiKey: provider.api_key,
      });
      await smm.requestRefill(order.external_order_id);
    } catch (err) {
      return NextResponse.json(
        {
          error:
            err instanceof Error
              ? err.message
              : "Le fournisseur a refusé la demande de Refill.",
        },
        { status: 502 }
      );
    }
  }

  await admin
    .from("orders")
    .update({ refill_status: "requested" })
    .eq("id", order.id);

  return NextResponse.json({
    ok: true,
    refill_status: "requested",
  });
}
