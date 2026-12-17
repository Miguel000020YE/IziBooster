import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { detectCountryFromHeaders } from "@/lib/geo/country";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: true, mode: "preview" });
  }

  let body: { sessionId?: string; path?: string; countryCode?: string } = {};
  try {
    body = await request.json();
  } catch {
    // Corps vide accepté
  }

  const headerCountry = detectCountryFromHeaders(request.headers);
  const bodyCountry =
    typeof body.countryCode === "string" &&
    /^[A-Za-z]{2}$/.test(body.countryCode.trim())
      ? body.countryCode.trim().toUpperCase()
      : null;

  const countryCode = headerCountry || bodyCountry || "XX";
  const path =
    typeof body.path === "string" && body.path.startsWith("/")
      ? body.path.slice(0, 120)
      : "/";
  const sessionId =
    typeof body.sessionId === "string" && body.sessionId.trim().length >= 8
      ? body.sessionId.trim().slice(0, 64)
      : crypto.randomUUID();

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const admin = createAdminClient();
    await admin.from("site_visits").insert({
      session_id: sessionId,
      country_code: countryCode,
      path,
      user_id: user?.id ?? null,
    });
  } catch {
    // Tolère l'absence éventuelle de migration avant application SQL
  }

  return NextResponse.json({ ok: true, countryCode });
}
