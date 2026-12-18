import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AdminPanelClient,
  type AdminPaymentMethodItem,
  type VisitorCountryStat,
} from "@/components/admin/admin-panel-client";
import { AdminSyncButton } from "@/components/admin/admin-sync-button";
import { Footer } from "@/components/footer";
import { NavbarServer } from "@/components/navbar-server";
import { Badge } from "@/components/ui/badge";
import { getCurrentUserWithProfile } from "@/lib/auth/session";
import {
  DEMO_ADMIN_EMAILS,
  DEMO_ADMIN_PROVIDERS,
  DEMO_ADMIN_SERVICES,
  DEMO_ADMIN_USERS,
  DEMO_ANNOUNCEMENTS,
  DEMO_ORDERS,
  DEMO_PAYMENT_METHODS,
  DEMO_TICKETS,
  DEMO_VISITOR_COUNTRIES,
} from "@/lib/demo-preview-data";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  getAdminSenderEmail,
  isServerEmailConfigured,
} from "@/lib/email/send-email";
import type { Database } from "@/types/database";

type AnnouncementRow = Database["public"]["Tables"]["announcements"]["Row"];

function aggregateVisitorCountries(
  rows: Array<{ country_code: string | null }>
): VisitorCountryStat[] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const code = (row.country_code || "XX").toUpperCase();
    counts.set(code, (counts.get(code) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([countryCode, visits]) => ({ countryCode, visits }))
    .sort((a, b) => b.visits - a.visits);
}

function maskMerchantId(raw?: string): string | null {
  if (!raw || !raw.trim()) return null;
  const clean = raw.trim();
  if (clean.length <= 6) return clean;
  return `${clean.slice(0, 4)}…${clean.slice(-3)}`;
}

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
              Gestion des visites, fournisseurs, passerelles de paiement, annonces, commandes et tickets.
            </p>
          </div>
          <AdminSyncButton />
        </div>

        <AdminPanelClient
          stats={{
            usersCount: DEMO_ADMIN_USERS.length,
            totalVisits: DEMO_VISITOR_COUNTRIES.reduce(
              (acc, item) => acc + item.visits,
              0
            ),
            ordersCount: DEMO_ORDERS.length,
            revenueXof: 7050,
            revenueUsd: 0,
            openTicketsCount: 1,
          }}
          visitorCountries={DEMO_VISITOR_COUNTRIES}
          paymentMethods={DEMO_PAYMENT_METHODS}
          announcements={DEMO_ANNOUNCEMENTS}
          providers={DEMO_ADMIN_PROVIDERS}
          services={DEMO_ADMIN_SERVICES}
          orders={DEMO_ORDERS}
          tickets={DEMO_TICKETS}
          emailConfigured
          senderEmail={getAdminSenderEmail()}
          sentEmailsCount={DEMO_ADMIN_EMAILS.length}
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
    usersCountRes,
    ordersTotalsRes,
    openTicketsCountRes,
    visitsRes,
    visitsCountRes,
    paymentMethodsRes,
    announcementsRes,
    emailsCountRes,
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
    admin.from("profiles").select("id", { count: "exact", head: true }),
    admin
      .from("orders")
      .select("amount_charged, currency")
      .neq("status", "canceled"),
    admin
      .from("support_tickets")
      .select("id", { count: "exact", head: true })
      .eq("status", "open"),
    admin
      .from("site_visits")
      .select("country_code")
      .order("created_at", { ascending: false })
      .limit(5000),
    admin.from("site_visits").select("id", { count: "exact", head: true }),
    admin
      .from("payment_methods")
      .select(
        "id, code, label, gateway, requires_phone, instructions, is_active, sort_order, config"
      )
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
    admin
      .from("announcements")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(20),
    admin.from("admin_emails").select("id", { count: "exact", head: true }),
  ]);

  const allOrders = ordersTotalsRes.data ?? [];
  const revenueXof = allOrders
    .filter((o) => o.currency !== "USD")
    .reduce((acc, o) => acc + Number(o.amount_charged), 0);
  const revenueUsd = allOrders
    .filter((o) => o.currency === "USD")
    .reduce((acc, o) => acc + Number(o.amount_charged), 0);

  const visitorCountries = aggregateVisitorCountries(visitsRes.data ?? []);
  const totalVisits =
    visitsCountRes.count ??
    visitorCountries.reduce((a, b) => a + b.visits, 0);

  const paymentMethods: AdminPaymentMethodItem[] = (
    paymentMethodsRes.data ?? []
  ).map((pm) => {
    const cfg =
      pm.config && typeof pm.config === "object" && !Array.isArray(pm.config)
        ? (pm.config as Record<string, unknown>)
        : {};
    const isCustom = Boolean(cfg.customApi) || pm.gateway === "manual";
    const rawGatewayLabel = isCustom
      ? "Passerelle API"
      : pm.gateway === "feexpay"
        ? "FeexPay"
        : pm.gateway === "fedapay"
          ? "FedaPay"
          : "CinetPay";

    const merchantId =
      (typeof cfg.merchantId === "string" && cfg.merchantId) ||
      (typeof cfg.shopId === "string" && cfg.shopId) ||
      (typeof cfg.siteId === "string" && cfg.siteId) ||
      undefined;

    return {
      id: pm.id,
      code: pm.code,
      label: pm.label,
      gateway: pm.gateway,
      gateway_label: rawGatewayLabel,
      api_url: typeof cfg.apiUrl === "string" ? cfg.apiUrl : null,
      merchant_id_preview: maskMerchantId(merchantId),
      requires_phone: pm.requires_phone,
      instructions: pm.instructions,
      is_active: pm.is_active,
      sort_order: pm.sort_order,
      has_credentials: Boolean(cfg.secretKey || cfg.apiKey),
    };
  });

  const announcements: AnnouncementRow[] = announcementsRes.data ?? [];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Administration IziBooster
          </h1>
          <p className="text-sm text-muted-foreground">
            Gestion des visites, fournisseurs, passerelles de paiement, annonces, commandes et tickets.
          </p>
        </div>
        <AdminSyncButton />
      </div>

      <AdminPanelClient
        stats={{
          usersCount: usersCountRes.count ?? 0,
          totalVisits,
          ordersCount: allOrders.length,
          revenueXof,
          revenueUsd,
          openTicketsCount: openTicketsCountRes.count ?? 0,
        }}
        visitorCountries={visitorCountries}
        paymentMethods={paymentMethods}
        announcements={announcements}
        providers={providersRes.data ?? []}
        services={servicesRes.data ?? []}
        orders={ordersRes.data ?? []}
        tickets={ticketsRes.data ?? []}
        emailConfigured={isServerEmailConfigured()}
        senderEmail={getAdminSenderEmail()}
        sentEmailsCount={emailsCountRes.error ? 0 : (emailsCountRes.count ?? 0)}
      />
    </div>
  );
}

export default function AdminPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <NavbarServer />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <AdminContent />
      </main>
      <Footer />
    </div>
  );
}
