import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminPanelClient } from "@/components/admin/admin-panel-client";
import { AdminSyncButton } from "@/components/admin/admin-sync-button";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { NavbarServer } from "@/components/navbar-server";
import { Badge } from "@/components/ui/badge";
import { getCurrentUserWithProfile } from "@/lib/auth/session";
import {
  DEMO_ADMIN_PROVIDERS,
  DEMO_ADMIN_SERVICES,
  DEMO_ADMIN_USERS,
  DEMO_ORDERS,
  DEMO_TICKETS,
} from "@/lib/demo-preview-data";
import { createAdminClient } from "@/lib/supabase/admin";

async function AdminContent() {
  const session = await getCurrentUserWithProfile();

  if (!session.supabaseConfigured) {
    return (
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs">
          <div className="space-y-0.5">
            <p className="font-semibold text-amber-800 dark:text-amber-300">
              Mode Aperçu Admin (Supabase non configuré)
            </p>
            <p className="text-muted-foreground">
              Renseignez <code className="font-mono">.env.local</code>, exécutez{" "}
              <code className="font-mono">supabase/migrations/</code> puis passez
              votre profil en <code className="font-mono">role = &apos;admin&apos;</code>.
            </p>
          </div>
          <Link href="/dashboard">
            <Badge variant="outline" className="cursor-pointer bg-background">
              Voir l&apos;aperçu Client →
            </Badge>
          </Link>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Administration IziBooster
            </h1>
            <p className="text-sm text-muted-foreground">
              Gestion des fournisseurs SMM v2, tarification, clients, commandes et tickets.
            </p>
          </div>
          <AdminSyncButton />
        </div>

        <AdminPanelClient
          stats={{
            usersCount: DEMO_ADMIN_USERS.length,
            ordersCount: DEMO_ORDERS.length,
            revenueXof: 7050,
            revenueUsd: 0,
            openTicketsCount: 1,
          }}
          providers={DEMO_ADMIN_PROVIDERS}
          services={DEMO_ADMIN_SERVICES}
          orders={DEMO_ORDERS}
          tickets={DEMO_TICKETS}
          users={DEMO_ADMIN_USERS}
        />
      </div>
    );
  }

  if (!session.user) {
    redirect("/connexion");
  }

  if (session.profile?.role !== "admin") {
    redirect("/dashboard");
  }

  const admin = createAdminClient();
  const [
    providersRes,
    servicesRes,
    ordersRes,
    ticketsRes,
    usersRes,
    usersCountRes,
    ordersTotalsRes,
    openTicketsCountRes,
  ] = await Promise.all([
    admin
      .from("smm_providers")
      .select("id, name, api_url, balance, is_active")
      .order("created_at", { ascending: false }),
    admin
      .from("services")
      .select("*")
      .order("platform", { ascending: true })
      .order("sale_rate_xof", { ascending: true }),
    admin
      .from("orders")
      .select(
        "id, status, amount_charged, currency, quantity, external_order_id, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(25),
    admin
      .from("support_tickets")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(15),
    admin
      .from("profiles")
      .select("id, email, full_name, role, balance_xof, balance_usd, created_at")
      .order("created_at", { ascending: false })
      .limit(20),
    admin.from("profiles").select("id", { count: "exact", head: true }),
    admin
      .from("orders")
      .select("amount_charged, currency")
      .neq("status", "canceled"),
    admin
      .from("support_tickets")
      .select("id", { count: "exact", head: true })
      .eq("status", "open"),
  ]);

  const allOrders = ordersTotalsRes.data ?? [];
  const revenueXof = allOrders
    .filter((o) => o.currency !== "USD")
    .reduce((acc, o) => acc + Number(o.amount_charged), 0);
  const revenueUsd = allOrders
    .filter((o) => o.currency === "USD")
    .reduce((acc, o) => acc + Number(o.amount_charged), 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Administration IziBooster
          </h1>
          <p className="text-sm text-muted-foreground">
            Gestion des fournisseurs SMM v2, tarification, clients, commandes et tickets.
          </p>
        </div>
        <AdminSyncButton />
      </div>

      <AdminPanelClient
        stats={{
          usersCount: usersCountRes.count ?? 0,
          ordersCount: allOrders.length,
          revenueXof,
          revenueUsd,
          openTicketsCount: openTicketsCountRes.count ?? 0,
        }}
        providers={providersRes.data ?? []}
        services={servicesRes.data ?? []}
        orders={ordersRes.data ?? []}
        tickets={ticketsRes.data ?? []}
        users={usersRes.data ?? []}
      />
    </div>
  );
}

export default function AdminPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Suspense fallback={<Navbar />}>
        <NavbarServer />
      </Suspense>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <Suspense
          fallback={
            <div className="py-12 text-center text-sm text-muted-foreground">
              Chargement du panneau d&apos;administration...
            </div>
          }
        >
          <AdminContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
