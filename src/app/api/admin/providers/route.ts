import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import { isPlaceholderProviderKey, SmmClient } from "@/lib/smm/client";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  let body: {
    id?: string;
    name?: string;
    apiUrl?: string;
    apiKey?: string;
    isActive?: boolean;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
  }

  const name = body.name?.trim();
  const apiUrl = body.apiUrl?.trim();
  const apiKey = body.apiKey?.trim();

  if (!name || !apiUrl || !apiKey) {
    return NextResponse.json(
      { error: "Nom, URL API et clé API sont requis." },
      { status: 400 }
    );
  }

  let balance = 0;
  if (!isPlaceholderProviderKey(apiKey)) {
    try {
      const client = new SmmClient({ apiUrl, apiKey });
      const bal = await client.getBalance();
      balance = bal.balance;
    } catch (err) {
      return NextResponse.json(
        {
          error:
            err instanceof Error
              ? `Connexion fournisseur échouée : ${err.message}`
              : "Impossible de contacter le fournisseur SMM.",
        },
        { status: 502 }
      );
    }
  }

  const admin = createAdminClient();
  if (body.id) {
    const { data, error } = await admin
      .from("smm_providers")
      .update({
        name,
        api_url: apiUrl,
        api_key: apiKey,
        balance,
        is_active: body.isActive ?? true,
      })
      .eq("id", body.id)
      .select("id, name, api_url, balance, is_active, created_at")
      .single();

    if (error) {
      return NextResponse.json(
        { error: "Erreur mise à jour fournisseur." },
        { status: 500 }
      );
    }
    return NextResponse.json({ provider: data });
  }

  const { data, error } = await admin
    .from("smm_providers")
    .insert({
      name,
      api_url: apiUrl,
      api_key: apiKey,
      balance,
      is_active: body.isActive ?? true,
    })
    .select("id, name, api_url, balance, is_active, created_at")
    .single();

  if (error) {
    return NextResponse.json(
      { error: "Erreur ajout fournisseur." },
      { status: 500 }
    );
  }

  return NextResponse.json({ provider: data }, { status: 201 });
}
