import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import { createAdminClient } from "@/lib/supabase/admin";
import type { AnnouncementSeverity, Database } from "@/types/database";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;

  let body: {
    title?: string;
    message?: string;
    severity?: AnnouncementSeverity;
    isActive?: boolean;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
  }

  const updates: Database["public"]["Tables"]["announcements"]["Update"] = {};
  if (typeof body.title === "string" && body.title.trim()) {
    updates.title = body.title.trim();
  }
  if (typeof body.message === "string" && body.message.trim()) {
    updates.message = body.message.trim();
  }
  if (body.severity) updates.severity = body.severity;
  if (typeof body.isActive === "boolean") updates.is_active = body.isActive;

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("announcements")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json(
      { error: "Impossible de mettre à jour l'annonce." },
      { status: 500 }
    );
  }

  return NextResponse.json({ announcement: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const admin = createAdminClient();
  const { error } = await admin.from("announcements").delete().eq("id", id);

  if (error) {
    return NextResponse.json(
      { error: "Impossible de supprimer l'annonce." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
