import { NextResponse } from "next/server";
import { getCurrentUserWithProfile } from "@/lib/auth/session";

export async function requireAdminApi() {
  const session = await getCurrentUserWithProfile();
  if (!session.supabaseConfigured) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Supabase non configuré." },
        { status: 503 }
      ),
    };
  }
  if (!session.user) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Non autorisé." }, { status: 401 }),
    };
  }
  if (session.profile?.role !== "admin") {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Accès réservé aux administrateurs." },
        { status: 403 }
      ),
    };
  }
  return { ok: true as const, userId: session.user.id };
}
