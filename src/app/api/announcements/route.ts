import { NextResponse } from "next/server";
import { DEMO_ANNOUNCEMENTS } from "@/lib/demo-preview-data";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      announcements: DEMO_ANNOUNCEMENTS.filter((a) => a.is_active),
    });
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ announcements: [] });
    }

    const { data, error } = await supabase
      .from("announcements")
      .select("id, title, message, severity, created_at")
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(5);

    if (error) {
      return NextResponse.json({ announcements: [] });
    }

    return NextResponse.json({ announcements: data ?? [] });
  } catch {
    return NextResponse.json({ announcements: [] });
  }
}
