import type { PublicAnnouncement } from "@/components/announcements/client-announcements-banner";
import { Navbar } from "@/components/navbar";
import { getCurrentUserWithProfile } from "@/lib/auth/session";
import { DEMO_ANNOUNCEMENTS } from "@/lib/demo-preview-data";
import { createClient } from "@/lib/supabase/server";

export async function NavbarServer() {
  const session = await getCurrentUserWithProfile();
  let announcements: PublicAnnouncement[] = [];

  if (!session.supabaseConfigured) {
    announcements = DEMO_ANNOUNCEMENTS.filter((a) => a.is_active);
  } else if (session.user) {
    try {
      const supabase = await createClient();
      const { data } = await supabase
        .from("announcements")
        .select("id, title, message, severity, created_at")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(5);
      announcements = (data ?? []) as PublicAnnouncement[];
    } catch {
      announcements = [];
    }
  }

  return (
    <Navbar
      isAuthenticated={Boolean(session.user)}
      userEmail={session.user?.email ?? null}
      balanceXof={Number(session.profile?.balance_xof ?? 0)}
      balanceUsd={Number(session.profile?.balance_usd ?? 0)}
      isAdmin={session.profile?.role === "admin"}
      announcements={announcements}
    />
  );
}
