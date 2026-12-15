import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { NavbarServer } from "@/components/navbar-server";
import { WalletPageClient } from "@/components/wallet/wallet-page-client";
import { getCurrentUserWithProfile } from "@/lib/auth/session";
import { DEMO_PROFILE, DEMO_TRANSACTIONS } from "@/lib/demo-preview-data";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Portefeuille",
  description:
    "Consultez votre solde, rechargez votre portefeuille et suivez votre activité.",
};

async function WalletContent({
  searchParams,
}: {
  searchParams: Promise<{ recharge?: string; amount?: string }>;
}) {
  const params = await searchParams;
  const session = await getCurrentUserWithProfile();
  const initialAmount = params.amount
    ? Number.parseInt(params.amount, 10)
    : undefined;

  if (!session.supabaseConfigured) {
    return (
      <WalletPageClient
        profile={DEMO_PROFILE}
        transactions={DEMO_TRANSACTIONS}
        referralCount={3}
        initialRechargeOpen={params.recharge === "1"}
        initialRechargeAmount={
          initialAmount && !Number.isNaN(initialAmount) ? initialAmount : undefined
        }
      />
    );
  }

  if (!session.user || !session.profile) {
    redirect("/connexion");
  }

  const supabase = await createClient();
  const [txRes, referralsRes] = await Promise.all([
    supabase
      .from("transactions")
      .select("*")
      .eq("user_id", session.user.id)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("referred_by", session.user.id),
  ]);

  return (
    <WalletPageClient
      profile={session.profile}
      transactions={txRes.data ?? []}
      referralCount={referralsRes.count ?? 0}
      initialRechargeOpen={params.recharge === "1"}
      initialRechargeAmount={
        initialAmount && !Number.isNaN(initialAmount) ? initialAmount : undefined
      }
    />
  );
}

export default function WalletPage({
  searchParams,
}: {
  searchParams: Promise<{ recharge?: string; amount?: string }>;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <Suspense fallback={<Navbar />}>
        <NavbarServer />
      </Suspense>

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-5 sm:px-6 sm:py-8">
        <Suspense
          fallback={
            <div className="py-12 text-center text-sm text-muted-foreground">
              Chargement de votre portefeuille...
            </div>
          }
        >
          <WalletContent searchParams={searchParams} />
        </Suspense>
      </main>

      <Footer />
    </div>
  );
}
