import { Suspense } from "react";
import {
  CheckCircle2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { FaqAccordion } from "@/components/faq-accordion";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { NavbarServer } from "@/components/navbar-server";
import { ExpressOrderFunnel } from "@/components/order/express-order-funnel";
import { getCurrentUserWithProfile } from "@/lib/auth/session";
import {
  FALLBACK_SERVICES,
  type PublicService,
} from "@/lib/catalog/fallback-services";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { SmmPlatform } from "@/types/database";

const VALID_PLATFORMS = new Set<SmmPlatform>([
  "tiktok",
  "instagram",
  "facebook",
  "telegram",
  "youtube",
  "whatsapp",
  "x",
]);

async function loadPublicServices(): Promise<PublicService[]> {
  if (!isSupabaseConfigured()) return FALLBACK_SERVICES;
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("services")
      .select(
        "id, platform, category, name, description, sale_rate_xof, sale_rate_usd, min_quantity, max_quantity, refill_available, average_speed, link_regex, is_active, created_at"
      )
      .eq("is_active", true)
      .order("sale_rate_xof", { ascending: true });
    if (data && data.length > 0) return data;
  } catch {
    // Fallback
  }
  return FALLBACK_SERVICES;
}

async function ExpressOrderSection({
  searchParams,
}: {
  searchParams: Promise<{ platform?: string; service?: string }>;
}) {
  const [params, services, session] = await Promise.all([
    searchParams,
    loadPublicServices(),
    getCurrentUserWithProfile(),
  ]);

  const initialPlatform =
    params.platform && VALID_PLATFORMS.has(params.platform as SmmPlatform)
      ? (params.platform as SmmPlatform)
      : "tiktok";

  return (
    <ExpressOrderFunnel
      services={services}
      initialPlatform={initialPlatform}
      initialServiceId={params.service}
      isAuthenticated={Boolean(session.user)}
      walletBalanceXof={Number(session.profile?.balance_xof ?? 0)}
      walletBalanceUsd={Number(session.profile?.balance_usd ?? 0)}
    />
  );
}

export default function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ platform?: string; service?: string }>;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <Suspense fallback={<Navbar />}>
        <NavbarServer />
      </Suspense>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10 px-4 py-6 sm:px-6 sm:py-8">
        {/* En-tête ultra-simple & direct : l'utilisateur passe commande dès le premier écran */}
        <section className="space-y-4 text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-3.5 py-1 text-xs font-semibold text-violet-700">
            <Sparkles className="size-3.5 text-violet-600" />
            Boost réseaux sociaux • Paiement Mobile Money FeexPay
          </div>

          <h1 className="mx-auto max-w-2xl text-3xl font-extrabold tracking-tight text-[#120d26] sm:text-4xl">
            Commandez vos <span className="text-violet-600">abonnés, likes &amp; vues</span> en 30 secondes
          </h1>

          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-[#4b4466]">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="size-4 text-emerald-600" />
              Sans mot de passe
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="size-4 text-emerald-600" />
              Démarrage dès 2 min
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="size-4 text-violet-600" />
              Remboursement auto si annulée
            </span>
          </div>
        </section>

        {/* Tunnel d'achat express au-dessus de la ligne de flottaison */}
        <section aria-label="Commander maintenant">
          <Suspense
            fallback={
              <ExpressOrderFunnel
                services={FALLBACK_SERVICES}
                isAuthenticated={false}
              />
            }
          >
            <ExpressOrderSection searchParams={searchParams} />
          </Suspense>
        </section>

        {/* FAQ claire façon Exo Booster */}
        <FaqAccordion />
      </main>

      <Footer />
    </div>
  );
}
