import { Suspense } from "react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { Footer } from "@/components/footer";
import { MorePageClient } from "@/components/more/more-page-client";
import { Navbar } from "@/components/navbar";
import { NavbarServer } from "@/components/navbar-server";
import { getCurrentUserWithProfile } from "@/lib/auth/session";
import {
  DEMO_PROFILE,
  DEMO_TICKETS,
  DEMO_TRANSACTIONS,
} from "@/lib/demo-preview-data";
import { detectCountryFromHeaders } from "@/lib/geo/country";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Plus",
  description:
    "Gérez votre compte, votre pays, le parrainage, le support, la langue et l'apparence.",
};

async function MoreContent() {
  const [session, headerStore] = await Promise.all([
    getCurrentUserWithProfile(),
    headers(),
  ]);
  const detectedCountryCode = detectCountryFromHeaders(headerStore);

  if (!session.supabaseConfigured) {
    const demoCommissions = DEMO_TRANSACTIONS.filter(
      (t) => t.type === "referral_commission" && t.status === "completed"
    ).reduce((acc, t) => acc + Number(t.amount), 0);

    return (
      <MorePageClient
        profile={DEMO_PROFILE}
        userEmail={DEMO_PROFILE.email}
        referralCount={3}
        totalCommissions={demoCommissions}
        tickets={DEMO_TICKETS}
        detectedCountryCode={detectedCountryCode}
      />
    );
  }

  if (!session.user) {
    return (
      <MorePageClient
        profile={null}
        userEmail={null}
        referralCount={0}
        totalCommissions={0}
        tickets={[]}
        detectedCountryCode={detectedCountryCode}
      />
    );
  }

  const supabase = await createClient();
  const [commissionsRes, referralsRes, ticketsRes] = await Promise.all([
    supabase
      .from("transactions")
      .select("amount")
      .eq("user_id", session.user.id)
      .eq("type", "referral_commission")
      .eq("status", "completed"),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("referred_by", session.user.id),
    supabase
      .from("support_tickets")
      .select("*")
      .eq("user_id", session.user.id)
      .order("created_at", { ascending: false })
      .limit(15),
  ]);

  const totalCommissions = (commissionsRes.data ?? []).reduce(
    (acc, row) => acc + Number(row.amount),
    0
  );

  return (
    <MorePageClient
      profile={session.profile}
      userEmail={session.user.email}
      referralCount={referralsRes.count ?? 0}
      totalCommissions={totalCommissions}
      tickets={ticketsRes.data ?? []}
      detectedCountryCode={detectedCountryCode}
    />
  );
}

export default function MorePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Suspense fallback={<Navbar />}>
        <NavbarServer />
      </Suspense>

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-5 sm:px-6 sm:py-8">
        <Suspense
          fallback={
            <div className="py-12 text-center text-sm text-muted-foreground">
              Chargement des paramètres...
            </div>
          }
        >
          <MoreContent />
        </Suspense>
      </main>

      <Footer />
    </div>
  );
}
