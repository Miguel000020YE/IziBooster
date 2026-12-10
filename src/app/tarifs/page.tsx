import { Suspense } from "react";
import type { Metadata } from "next";
import { ServicesCatalogClient } from "@/components/catalog/services-catalog-client";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { NavbarServer } from "@/components/navbar-server";
import { Badge } from "@/components/ui/badge";
import {
  FALLBACK_SERVICES,
  type PublicService,
} from "@/lib/catalog/fallback-services";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Tarifs & Catalogue des Services SMM",
  description:
    "Consultez tous nos tarifs SMM en FCFA (XOF) et USD pour TikTok, Instagram, Facebook, YouTube, Telegram, WhatsApp et X.",
};

async function loadCatalogServices(): Promise<PublicService[]> {
  if (!isSupabaseConfigured()) return FALLBACK_SERVICES;
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("services")
      .select(
        "id, platform, category, name, description, sale_rate_xof, sale_rate_usd, min_quantity, max_quantity, refill_available, average_speed, link_regex, is_active, created_at"
      )
      .eq("is_active", true)
      .order("platform", { ascending: true })
      .order("sale_rate_xof", { ascending: true });
    if (data && data.length > 0) return data;
  } catch {
    // Fallback
  }
  return FALLBACK_SERVICES;
}

async function CatalogContent() {
  const services = await loadCatalogServices();
  return <ServicesCatalogClient services={services} />;
}

export default function TarifsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Suspense fallback={<Navbar />}>
        <NavbarServer />
      </Suspense>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 sm:py-12">
        <section className="space-y-3">
          <Badge variant="secondary">Catalogue temps réel • XOF &amp; USD</Badge>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Tarifs &amp; Services SMM
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
            Comparez nos services par plateforme, délai moyen et garantie Refill,
            puis lancez votre commande en 1 clic.
          </p>
        </section>

        <Suspense
          fallback={<ServicesCatalogClient services={FALLBACK_SERVICES} />}
        >
          <CatalogContent />
        </Suspense>
      </main>

      <Footer />
    </div>
  );
}
