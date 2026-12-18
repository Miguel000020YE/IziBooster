import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import { DEMO_ADMIN_EMAILS } from "@/lib/demo-preview-data";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";

function isMissingTableError(code?: string | null) {
  return code === "42P01" || code === "PGRST205";
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim() ?? "";
  const page = Math.max(
    1,
    Number.parseInt(searchParams.get("page") ?? "1", 10) || 1
  );
  const limit = Math.min(
    50,
    Math.max(10, Number.parseInt(searchParams.get("limit") ?? "20", 10) || 20)
  );

  if (!isSupabaseConfigured()) {
    const qLower = query.toLowerCase();
    const filtered = qLower
      ? DEMO_ADMIN_EMAILS.filter(
          (item) =>
            item.recipient_email.toLowerCase().includes(qLower) ||
            (item.recipient_name ?? "").toLowerCase().includes(qLower) ||
            item.subject.toLowerCase().includes(qLower) ||
            item.message.toLowerCase().includes(qLower)
        )
      : DEMO_ADMIN_EMAILS;

    return NextResponse.json({
      emails: filtered,
      total: filtered.length,
      page: 1,
      totalPages: 1,
      tableMissing: false,
    });
  }

  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const admin = createAdminClient();
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let builder = admin
    .from("admin_emails")
    .select("*", { count: "exact" });

  if (query) {
    const escaped = query.replace(/[,%()]/g, " ").trim();
    if (escaped) {
      builder = builder.or(
        `recipient_email.ilike.%${escaped}%,recipient_name.ilike.%${escaped}%,subject.ilike.%${escaped}%,message.ilike.%${escaped}%`
      );
    }
  }

  const { data, count, error } = await builder
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) {
    if (isMissingTableError(error.code)) {
      return NextResponse.json({
        emails: [],
        total: 0,
        page: 1,
        totalPages: 1,
        tableMissing: true,
      });
    }
    return NextResponse.json(
      { error: "Impossible de charger l'historique des e-mails." },
      { status: 500 }
    );
  }

  const total = count ?? data?.length ?? 0;
  return NextResponse.json({
    emails: data ?? [],
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    tableMissing: false,
  });
}
