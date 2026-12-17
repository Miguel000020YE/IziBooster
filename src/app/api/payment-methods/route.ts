import { NextResponse } from "next/server";
import { PAYMENT_METHODS } from "@/lib/constants/platforms";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export interface PublicPaymentMethod {
  id: string;
  code: string;
  label: string;
  gateway: "feexpay" | "fedapay" | "cinetpay" | "manual";
  requires_phone: boolean;
  instructions: string | null;
}

const FALLBACK_PUBLIC_METHODS: PublicPaymentMethod[] = PAYMENT_METHODS.map(
  (m) => ({
    id: m.id,
    code: m.id,
    label: m.label,
    gateway: "feexpay",
    requires_phone: m.id !== "card",
    instructions: null,
  })
);

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ methods: FALLBACK_PUBLIC_METHODS });
  }

  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("payment_methods")
      .select("id, code, label, gateway, requires_phone, instructions")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });

    if (error || !data || data.length === 0) {
      return NextResponse.json({ methods: FALLBACK_PUBLIC_METHODS });
    }

    return NextResponse.json({ methods: data });
  } catch {
    return NextResponse.json({ methods: FALLBACK_PUBLIC_METHODS });
  }
}
