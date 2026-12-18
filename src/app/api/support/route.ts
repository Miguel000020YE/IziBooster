import { NextResponse } from "next/server";
import { sendInboundContactEmail } from "@/lib/email/send-email";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ tickets: [] });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("support_tickets")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: "Impossible de charger vos tickets." },
      { status: 500 }
    );
  }

  return NextResponse.json({ tickets: data ?? [] });
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase non configuré." },
      { status: 503 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  let body: { subject?: string; message?: string; orderIds?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
  }

  const subject = body.subject?.trim() ?? "";
  const message = body.message?.trim() ?? "";
  const orderIds = body.orderIds?.trim() || null;

  if (subject.length < 3 || message.length < 10) {
    return NextResponse.json(
      {
        error:
          "Veuillez renseigner un sujet (3 car. min) et un message détaillé (10 car. min).",
      },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("support_tickets")
    .insert({
      user_id: user.id,
      subject,
      message,
      order_ids: orderIds,
      status: "open",
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json(
      { error: "Impossible de créer le ticket de support." },
      { status: 500 }
    );
  }

  let emailNotified = false;
  if (user.email) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .maybeSingle();

    const mailResult = await sendInboundContactEmail({
      senderName: profile?.full_name ?? null,
      senderEmail: user.email,
      subject,
      message,
      orderIds,
      userId: user.id,
      source: "Ticket support client",
    });
    emailNotified = mailResult.ok;
  }

  return NextResponse.json({ ticket: data, emailNotified }, { status: 201 });
}
