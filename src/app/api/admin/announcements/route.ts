import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import { createAdminClient } from "@/lib/supabase/admin";
import type { AnnouncementSeverity } from "@/types/database";

const VALID_SEVERITIES = new Set<AnnouncementSeverity>([
  "info",
  "warning",
  "success",
]);

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  let body: {
    title?: string;
    message?: string;
    severity?: AnnouncementSeverity;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
  }

  const title = body.title?.trim() ?? "";
  const message = body.message?.trim() ?? "";
  const severity: AnnouncementSeverity =
    body.severity && VALID_SEVERITIES.has(body.severity)
      ? body.severity
      : "info";

  if (title.length < 3 || message.length < 5) {
    return NextResponse.json(
      {
        error:
          "Veuillez renseigner un titre (3 car. min) et un message (5 car. min).",
      },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("announcements")
    .insert({
      title,
      message,
      severity,
      is_active: true,
      created_by: auth.userId,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json(
      { error: "Impossible de publier l'annonce." },
      { status: 500 }
    );
  }

  return NextResponse.json({ announcement: data }, { status: 201 });
}
