import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import { DEMO_ADMIN_USERS } from "@/lib/demo-preview-data";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim() ?? "";
  const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1);
  const limit = Math.min(50, Math.max(10, Number.parseInt(searchParams.get("limit") ?? "25", 10) || 25));

  if (!isSupabaseConfigured()) {
    const filtered = query
      ? DEMO_ADMIN_USERS.filter(
          (u) =>
            u.email?.toLowerCase().includes(query.toLowerCase()) ||
            u.full_name?.toLowerCase().includes(query.toLowerCase())
        )
      : DEMO_ADMIN_USERS;
    return NextResponse.json({
      users: filtered,
      total: filtered.length,
      page: 1,
      totalPages: 1,
    });
  }

  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const admin = createAdminClient();
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let builder = admin
    .from("profiles")
    .select("id, email, full_name, role, balance_xof, balance_usd, created_at", {
      count: "exact",
    });

  if (query) {
    const escaped = query.replace(/[,%()]/g, " ").trim();
    if (escaped) {
      builder = builder.or(
        `email.ilike.%${escaped}%,full_name.ilike.%${escaped}%`
      );
    }
  }

  const { data, count, error } = await builder
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) {
    return NextResponse.json(
      { error: "Impossible de charger la liste des utilisateurs." },
      { status: 500 }
    );
  }

  const total = count ?? (data?.length ?? 0);
  return NextResponse.json({
    users: data ?? [],
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
}
