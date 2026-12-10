import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import { isPlaceholderProviderKey, SmmClient } from "@/lib/smm/client";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";

async function runSync(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ synced: 0, message: "Supabase non configuré." });
  }

  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");
  const hasValidCronSecret = Boolean(
    cronSecret && authHeader === `Bearer ${cronSecret}`
  );

  if (!hasValidCronSecret) {
    const adminAuth = await requireAdminApi();
    if (!adminAuth.ok) {
      return adminAuth.response;
    }
  }

  const admin = createAdminClient();
  const { data: activeOrders, error } = await admin
    .from("orders")
    .select(
      "id, external_order_id, status, quantity, services(smm_providers(api_url, api_key))"
    )
    .in("status", ["pending", "processing", "in_progress"])
    .not("external_order_id", "is", null)
    .limit(100);

  if (error) {
    return NextResponse.json(
      { error: "Erreur lecture des commandes actives." },
      { status: 500 }
    );
  }

  let synced = 0;
  let refunded = 0;

  for (const order of activeOrders ?? []) {
    if (!order.external_order_id || order.external_order_id.startsWith("SIM-")) {
      continue;
    }

    const serviceInfo = Array.isArray(order.services)
      ? order.services[0]
      : order.services;
    const provider = Array.isArray(serviceInfo?.smm_providers)
      ? serviceInfo.smm_providers[0]
      : serviceInfo?.smm_providers;

    if (!provider || isPlaceholderProviderKey(provider.api_key)) {
      continue;
    }

    try {
      const smm = new SmmClient({
        apiUrl: provider.api_url,
        apiKey: provider.api_key,
      });
      const remote = await smm.getOrderStatus(order.external_order_id);

      const { data: rpcResult } = await admin.rpc(
        "sync_order_status_with_refund",
        {
          p_order_id: order.id,
          p_new_status: remote.status,
          p_start_count: remote.startCount,
          p_remains: remote.remains,
        }
      );

      synced += 1;
      const refundAmt = Number(
        (rpcResult as { refund_amount?: number } | null)?.refund_amount ?? 0
      );
      if (refundAmt > 0) refunded += 1;
    } catch {
      // Continue la boucle sur les autres commandes
    }
  }

  return NextResponse.json({ ok: true, synced, refunded });
}

export async function GET(request: Request) {
  return runSync(request);
}

export async function POST(request: Request) {
  return runSync(request);
}
