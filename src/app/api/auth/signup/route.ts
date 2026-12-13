import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";

interface SignupBody {
  email?: unknown;
  password?: unknown;
  fullName?: unknown;
  referralCode?: unknown;
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      {
        ok: false,
        error: "Service d'inscription temporairement indisponible.",
      },
      { status: 503 }
    );
  }

  let body: SignupBody;
  try {
    body = (await request.json()) as SignupBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Requête JSON invalide." },
      { status: 400 }
    );
  }

  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const fullNameRaw =
    typeof body.fullName === "string" ? body.fullName.trim() : "";
  const referralCode =
    typeof body.referralCode === "string"
      ? body.referralCode.trim().toUpperCase()
      : "";

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { ok: false, error: "Adresse email invalide." },
      { status: 400 }
    );
  }

  if (password.length < 6 || password.length > 128) {
    return NextResponse.json(
      {
        ok: false,
        error: "Le mot de passe doit contenir au moins 6 caractères.",
      },
      { status: 400 }
    );
  }

  const effectiveName = fullNameRaw || email.split("@")[0] || "Client";

  try {
    const admin = createAdminClient();
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: effectiveName,
        ...(referralCode ? { referral_code: referralCode } : {}),
      },
    });

    if (error) {
      const msg = error.message.toLowerCase();
      if (
        msg.includes("already") ||
        msg.includes("registered") ||
        msg.includes("exists")
      ) {
        return NextResponse.json(
          {
            ok: false,
            error: "Un compte existe déjà avec cet email. Connectez-vous.",
          },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { ok: false, error: error.message || "Impossible de créer le compte." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { ok: true, userId: data.user?.id },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/auth/signup]", err);
    return NextResponse.json(
      { ok: false, error: "Erreur serveur lors de l'inscription." },
      { status: 500 }
    );
  }
}
