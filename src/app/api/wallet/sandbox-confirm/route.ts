import { NextResponse } from "next/server";
import { isFeexPayConfigured } from "@/lib/payments/gateway";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

/**
 * Confirmation sandbox locale uniquement lorsqu'aucune passerelle (FeexPay/FedaPay/CinetPay) n'est configurée.
 */
export async function POST(request: Request) {
  const hasGatewayConfigured =
    isFeexPayConfigured() ||
    Boolean(
      process.env.FEDAPAY_SECRET_KEY &&
        process.env.FEDAPAY_ENVIRONMENT === "live"
    ) ||
    Boolean(process.env.CINETPAY_API_KEY && process.env.CINETPAY_SITE_ID);

  if (hasGatewayConfigured) {
    return NextResponse.json(
      { error: "Confirmation sandbox locale désactivée quand une passerelle est configurée." },
      { status: 403 }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase non configuré." },
      { status: 503 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  let body: { reference?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
  }

  if (!body.reference) {
    return NextResponse.json({ error: "Référence requise." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: tx } = await admin
    .from("transactions")
    .select("id, user_id")
    .eq("gateway_reference", body.reference)
    .single();

  if (!tx || tx.user_id !== user.id) {
    return NextResponse.json(
      { error: "Transaction introuvable pour cet utilisateur." },
      { status: 404 }
    );
  }

  const { data, error } = await admin.rpc("credit_wallet_from_deposit", {
    p_gateway_reference: body.reference,
    p_commission_rate: 0.07,
  });

  if (error) {
    return NextResponse.json(
      { error: "Erreur lors du crédit sandbox." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, result: data });
}
