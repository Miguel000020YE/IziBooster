import { NextResponse } from "next/server";
import { sendInboundContactEmail } from "@/lib/email/send-email";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  let body: {
    name?: string;
    email?: string;
    subject?: string;
    message?: string;
    orderIds?: string;
    website?: string;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
  }

  // Champ honeypot anti-spam : si rempli par un bot, ignorer silencieusement
  if (body.website && body.website.trim().length > 0) {
    return NextResponse.json({ ok: true, ticketCreated: false });
  }

  let userId: string | null = null;
  let sessionEmail: string | null = null;
  let sessionName: string | null = null;

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        userId = user.id;
        sessionEmail = user.email?.trim() || null;
        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name, email")
          .eq("id", user.id)
          .maybeSingle();
        sessionName = profile?.full_name?.trim() || null;
        sessionEmail = profile?.email?.trim() || sessionEmail;
      }
    } catch {
      // L'envoi reste disponible même si la session ne peut pas être lue
    }
  }

  const senderEmail = (body.email?.trim() || sessionEmail || "").toLowerCase();
  const senderName = body.name?.trim() || sessionName || null;
  const subject = body.subject?.trim() ?? "";
  const message = body.message?.trim() ?? "";
  const orderIds = body.orderIds?.trim() || null;

  if (!EMAIL_REGEX.test(senderEmail)) {
    return NextResponse.json(
      { error: "Veuillez renseigner une adresse e-mail valide." },
      { status: 400 }
    );
  }

  if (subject.length < 3 || subject.length > 160) {
    return NextResponse.json(
      { error: "Veuillez renseigner un sujet (entre 3 et 160 caractères)." },
      { status: 400 }
    );
  }

  if (message.length < 5 || message.length > 4000) {
    return NextResponse.json(
      {
        error:
          "Veuillez rédiger un message clair (entre 5 et 4 000 caractères).",
      },
      { status: 400 }
    );
  }

  let ticketCreated = false;
  if (isSupabaseConfigured() && userId) {
    try {
      const supabase = await createClient();
      const { error: ticketError } = await supabase
        .from("support_tickets")
        .insert({
          user_id: userId,
          subject,
          message,
          order_ids: orderIds,
          status: "open",
        });
      ticketCreated = !ticketError;
    } catch {
      ticketCreated = false;
    }
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      ok: true,
      provider: "preview",
      ticketCreated,
    });
  }

  const emailRes = await sendInboundContactEmail({
    senderName,
    senderEmail,
    subject,
    message,
    orderIds,
    userId,
    source: "/contact",
  });

  if (!emailRes.ok && !ticketCreated) {
    return NextResponse.json(
      {
        error:
          "Impossible d'envoyer votre message pour le moment. Vous pouvez aussi écrire directement à roblonde@izibooster.site.",
      },
      { status: 502 }
    );
  }

  return NextResponse.json({
    ok: true,
    emailSent: emailRes.ok,
    ticketCreated,
  });
}
