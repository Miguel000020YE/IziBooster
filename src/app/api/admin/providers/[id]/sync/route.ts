import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import { isPlaceholderProviderKey, SmmClient } from "@/lib/smm/client";
import { createAdminClient } from "@/lib/supabase/admin";
import type { SmmPlatform } from "@/types/database";

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&#039;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function detectPlatform(text: string): SmmPlatform | null {
  const lower = text.toLowerCase();
  if (lower.includes("tiktok")) return "tiktok";
  if (lower.includes("instagram")) return "instagram";
  if (lower.includes("facebook")) return "facebook";
  if (lower.includes("youtube")) return "youtube";
  if (lower.includes("telegram")) return "telegram";
  if (lower.includes("whatsapp")) return "whatsapp";
  if (/\btwitter\b|\bx\.com\b|\bx\s*\(twitter\)/.test(lower)) return "x";
  return null;
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  let body: { importServices?: boolean; marginMultiplier?: number; usdToXof?: number } = {};
  try {
    body = await request.json();
  } catch {
    // Corps vide accepté pour un simple rafraîchissement de solde
  }

  const admin = createAdminClient();
  const { data: provider, error } = await admin
    .from("smm_providers")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !provider) {
    return NextResponse.json(
      { error: "Fournisseur introuvable." },
      { status: 404 }
    );
  }

  if (isPlaceholderProviderKey(provider.api_key)) {
    return NextResponse.json(
      { error: "Renseignez d'abord une vraie clé API fournisseur." },
      { status: 400 }
    );
  }

  const client = new SmmClient({
    apiUrl: provider.api_url,
    apiKey: provider.api_key,
  });

  try {
    const balanceResult = await client.getBalance();
    await admin
      .from("smm_providers")
      .update({ balance: balanceResult.balance })
      .eq("id", provider.id);

    let imported = 0;

    if (body.importServices) {
      const margin = Math.max(1.1, Number(body.marginMultiplier ?? 2.5));
      const usdToXof = Math.max(100, Number(body.usdToXof ?? 620));
      const remoteServices = await client.getServices();

      const { data: existingServices } = await admin
        .from("services")
        .select("provider_service_id")
        .eq("provider_id", provider.id);

      const existingIds = new Set(
        (existingServices ?? []).map((s) => s.provider_service_id)
      );

      const toInsert = [];
      for (const item of remoteServices.slice(0, 100)) {
        const providerServiceId = String(item.service ?? "");
        const name = decodeHtmlEntities(String(item.name ?? ""));
        const category = decodeHtmlEntities(String(item.category ?? "General"));
        const platform = detectPlatform(`${category} ${name}`);
        const costRate = Number(item.rate ?? 0);

        if (
          !providerServiceId ||
          !name ||
          !platform ||
          costRate <= 0 ||
          existingIds.has(providerServiceId)
        ) {
          continue;
        }

        const saleUsd = Math.max(0.05, Math.round(costRate * margin * 100) / 100);
        const saleXof = Math.max(50, Math.ceil((saleUsd * usdToXof) / 50) * 50);

        toInsert.push({
          provider_id: provider.id,
          provider_service_id: providerServiceId,
          platform,
          category,
          name,
          cost_rate: costRate,
          sale_rate_usd: saleUsd,
          sale_rate_xof: saleXof,
          min_quantity: Number.parseInt(String(item.min ?? 10), 10) || 10,
          max_quantity:
            Number.parseInt(String(item.max ?? 100000), 10) || 100000,
          refill_available: Boolean(item.refill),
          is_active: true,
        });
      }

      if (toInsert.length > 0) {
        const { error: insertErr } = await admin
          .from("services")
          .insert(toInsert);
        if (!insertErr) {
          imported = toInsert.length;
        }
      }
    }

    return NextResponse.json({
      ok: true,
      balance: balanceResult.balance,
      currency: balanceResult.currency,
      imported,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Échec de synchronisation avec le fournisseur.",
      },
      { status: 502 }
    );
  }
}
