import { NextResponse } from "next/server";
import { FALLBACK_SERVICES } from "@/lib/catalog/fallback-services";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { SmmPlatform } from "@/types/database";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const platform = searchParams.get("platform") as SmmPlatform | null;

  if (!isSupabaseConfigured()) {
    const filtered = platform
      ? FALLBACK_SERVICES.filter((s) => s.platform === platform)
      : FALLBACK_SERVICES;
    return NextResponse.json({ services: filtered, source: "fallback" });
  }

  try {
    const supabase = await createClient();
    let query = supabase
      .from("services")
      .select(
        "id, platform, category, name, description, sale_rate_xof, sale_rate_usd, min_quantity, max_quantity, refill_available, average_speed, link_regex, is_active, created_at"
      )
      .eq("is_active", true)
      .order("platform", { ascending: true })
      .order("sale_rate_xof", { ascending: true });

    if (platform) {
      query = query.eq("platform", platform);
    }

    const { data, error } = await query;

    if (error || !data || data.length === 0) {
      const filtered = platform
        ? FALLBACK_SERVICES.filter((s) => s.platform === platform)
        : FALLBACK_SERVICES;
      return NextResponse.json({ services: filtered, source: "fallback" });
    }

    return NextResponse.json({ services: data, source: "supabase" });
  } catch {
    const filtered = platform
      ? FALLBACK_SERVICES.filter((s) => s.platform === platform)
      : FALLBACK_SERVICES;
    return NextResponse.json({ services: filtered, source: "fallback" });
  }
}
