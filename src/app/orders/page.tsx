import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { NavbarServer } from "@/components/navbar-server";
import {
  OrdersPageClient,
  type OrderWithService,
} from "@/components/orders/orders-page-client";
import { getCurrentUserWithProfile } from "@/lib/auth/session";
import { DEMO_ORDERS } from "@/lib/demo-preview-data";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Mes commandes",
  description: "Suivez vos commandes et leur progression en temps réel.",
};

async function OrdersContent() {
  const session = await getCurrentUserWithProfile();

  if (!session.supabaseConfigured) {
    return <OrdersPageClient initialOrders={DEMO_ORDERS} />;
  }

  if (!session.user) {
    redirect("/connexion");
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("orders")
    .select(
      "*, services(name, platform, category, refill_available)"
    )
    .eq("user_id", session.user.id)
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <OrdersPageClient
      initialOrders={(data ?? []) as OrderWithService[]}
    />
  );
}

export default function OrdersPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Suspense fallback={<Navbar />}>
        <NavbarServer />
      </Suspense>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <Suspense
          fallback={
            <div className="py-12 text-center text-sm text-muted-foreground">
              Chargement de vos commandes...
            </div>
          }
        >
          <OrdersContent />
        </Suspense>
      </main>

      <Footer />
    </div>
  );
}
