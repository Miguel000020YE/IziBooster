import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { NavbarServer } from "@/components/navbar-server";
import { DashboardClient } from "@/components/dashboard/dashboard-client";
import { Badge } from "@/components/ui/badge";
import { getCurrentUserWithProfile } from "@/lib/auth/session";
import {
  DEMO_ORDERS,
  DEMO_PROFILE,
  DEMO_TICKETS,
  DEMO_TRANSACTIONS,
} from "@/lib/demo-preview-data";
import { createClient } from "@/lib/supabase/server";

async function DashboardContent({
  searchParams,
}: {
  searchParams: Promise<{ recharge?: string; amount?: string }>;
}) {
  const params = await searchParams;
  const session = await getCurrentUserWithProfile();

  if (!session.supabaseConfigured) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs">
          <div className="space-y-0.5">
            <p className="font-semibold text-amber-800 dark:text-amber-300">
              Mode Aperçu (Supabase non configuré)
            </p>
            <p className="text-muted-foreground">
              Données de démonstration affichées. Renseignez{" "}
              <code className="font-mono">.env.local</code> pour activer les comptes
              et paiements réels.
            </p>
          </div>
          <Link href="/admin">
            <Badge variant="outline" className="cursor-pointer bg-background">
              Voir l&apos;aperçu Admin →
            </Badge>
          </Link>
        </div>

        <DashboardClient
          profile={DEMO_PROFILE}
          orders={DEMO_ORDERS}
          transactions={DEMO_TRANSACTIONS}
          tickets={DEMO_TICKETS}
          referralCount={3}
          initialRechargeOpen={params.recharge === "1"}
          initialRechargeAmount={
            params.amount ? Number.parseInt(params.amount, 10) : undefined
          }
        />
      </div>
    );
  }

  if (!session.user || !session.profile) {
    redirect("/connexion");
  }

  const supabase = await createClient();

  const [ordersRes, txRes, ticketsRes, referralsRes] = await Promise.all([
    supabase
      .from("orders")
      .select(
        "*, services(name, platform, category, refill_available)"
      )
      .eq("user_id", session.user.id)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("transactions")
      .select("*")
      .eq("user_id", session.user.id)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("support_tickets")
      .select("*")
      .eq("user_id", session.user.id)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("referred_by", session.user.id),
  ]);

  return (
    <DashboardClient
      profile={session.profile}
      orders={ordersRes.data ?? []}
      transactions={txRes.data ?? []}
      tickets={ticketsRes.data ?? []}
      referralCount={referralsRes.count ?? 0}
      initialRechargeOpen={params.recharge === "1"}
      initialRechargeAmount={
        params.amount ? Number.parseInt(params.amount, 10) : undefined
      }
    />
  );
}

export default function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ recharge?: string; amount?: string }>;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <Suspense fallback={<Navbar />}>
        <NavbarServer />
      </Suspense>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <Suspense
          fallback={
            <div className="py-12 text-center text-sm text-muted-foreground">
              Chargement de votre tableau de bord...
            </div>
          }
        >
          <DashboardContent searchParams={searchParams} />
        </Suspense>
      </main>

      <Footer />
    </div>
  );
}
