import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ balanceXof: 0, balanceUsd: 0 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("balance_xof, balance_usd")
    .eq("id", user.id)
    .single();

  return NextResponse.json({
    balanceXof: Number(profile?.balance_xof ?? 0),
    balanceUsd: Number(profile?.balance_usd ?? 0),
  });
}
