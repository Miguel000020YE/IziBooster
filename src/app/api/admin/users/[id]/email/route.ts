import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import { DEMO_ADMIN_EMAILS, DEMO_ADMIN_USERS } from "@/lib/demo-preview-data";
import { getAdminSenderEmail, sendAdminEmail } from "@/lib/email/send-email";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  let body: { subject?: string; message?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
  }

  const subject = body.subject?.trim() ?? "";
  const message = body.message?.trim() ?? "";

  if (subject.length < 2 || message.length < 3) {
    return NextResponse.json(
      {
        error:
          "Veuillez renseigner un objet (2 car. min) et un message (3 car. min).",
      },
      { status: 400 }
    );
  }

  if (!isSupabaseConfigured()) {
    const demoUser = DEMO_ADMIN_USERS.find((u) => u.id === id);
    if (!demoUser?.email) {
      return NextResponse.json(
        { error: "Utilisateur introuvable." },
        { status: 404 }
      );
    }
    DEMO_ADMIN_EMAILS.unshift({
      id: `email-demo-${Date.now()}`,
      recipient_user_id: demoUser.id,
      recipient_email: demoUser.email,
      recipient_name: demoUser.full_name,
      sender_email: getAdminSenderEmail(),
      subject,
      message,
      provider: "preview",
      status: "sent",
      error_message: null,
      sent_by: null,
      created_at: new Date().toISOString(),
    });
    return NextResponse.json({
      ok: true,
      provider: "preview",
      to: demoUser.email,
      historySaved: true,
    });
  }

  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("email, full_name")
    .eq("id", id)
    .maybeSingle();

  let recipientEmail = profile?.email?.trim() || null;
  const recipientName = profile?.full_name?.trim() || null;

  if (!recipientEmail) {
    const { data: authUser } = await admin.auth.admin.getUserById(id);
    recipientEmail = authUser?.user?.email?.trim() || null;
  }

  if (!recipientEmail) {
    return NextResponse.json(
      { error: "Cet utilisateur ne possède pas d'adresse e-mail enregistrée." },
      { status: 404 }
    );
  }

  const senderEmail = getAdminSenderEmail();
  const result = await sendAdminEmail({
    to: recipientEmail,
    recipientName,
    subject,
    message,
  });

  let historySaved = false;
  if (result.ok || result.code === "send_failed") {
    const { error: logError } = await admin.from("admin_emails").insert({
      recipient_user_id: id,
      recipient_email: recipientEmail,
      recipient_name: recipientName,
      sender_email: senderEmail,
      subject,
      message,
      provider: result.ok ? result.provider : "smtp",
      status: result.ok ? "sent" : "failed",
      error_message: result.ok ? null : result.error,
      sent_by: auth.userId,
    });
    historySaved = !logError;
  }

  if (!result.ok) {
    const status = result.code === "not_configured" ? 422 : 502;
    return NextResponse.json(
      {
        error: result.error,
        code: result.code,
        to: recipientEmail,
        historySaved,
      },
      { status }
    );
  }

  return NextResponse.json({
    ok: true,
    provider: result.provider,
    to: recipientEmail,
    historySaved,
    savedToSentFolder: result.savedToSentFolder,
  });
}
