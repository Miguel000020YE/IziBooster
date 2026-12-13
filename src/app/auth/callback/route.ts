import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const errorParam = searchParams.get("error");
  const errorDescription = searchParams.get("error_description");
  const nextParam = searchParams.get("next") ?? "/dashboard";
  const safeNext =
    nextParam.startsWith("/") && !nextParam.startsWith("//")
      ? nextParam
      : "/dashboard";

  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto") ?? "https";
  const isLocalEnv = process.env.NODE_ENV === "development";

  const redirectOrigin =
    !isLocalEnv && forwardedHost
      ? `${forwardedProto}://${forwardedHost}`
      : origin;

  if (errorParam) {
    const msg = errorDescription || errorParam;
    return NextResponse.redirect(
      `${redirectOrigin}/connexion?error=auth_callback&message=${encodeURIComponent(msg)}`
    );
  }

  if (code && isSupabaseConfigured()) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${redirectOrigin}${safeNext}`);
    }
    return NextResponse.redirect(
      `${redirectOrigin}/connexion?error=auth_callback&message=${encodeURIComponent(
        error.message
      )}`
    );
  }

  return NextResponse.redirect(`${redirectOrigin}/connexion?error=auth_callback`);
}
