import Link from "next/link";
import {
  CheckCircle2,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Footer } from "@/components/footer";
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

async function HomeMain({
  searchParams,
}: {
  searchParams: Promise<{ platform?: string; service?: string }>;
}) {
  const [params, services, session] = await Promise.all([
    searchParams,
    loadPublicServices(),
    getCurrentUserWithProfile(),
  ]);

  const isAuthenticated = Boolean(session.user);
  const initialPlatform =
    params.platform && VALID_PLATFORMS.has(params.platform as SmmPlatform)
      ? (params.platform as SmmPlatform)
      : "tiktok";

  return (
    <main
      className={`mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 sm:px-6 ${
        isAuthenticated ? "gap-3 py-3 sm:py-5" : "gap-6 py-4 sm:py-7"
      }`}
    >
      {/* Page d'accueil visible uniquement pour les visiteurs non connectés */}
      {!isAuthenticated && (
        <section className="space-y-4 text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-3.5 py-1 text-xs font-semibold text-violet-700 dark:border-violet-800/60 dark:bg-violet-950/60 dark:text-violet-200">
            <Sparkles className="size-3.5 text-violet-600 dark:text-violet-300" />
            Boost réseaux sociaux • Paiement Mobile Money
          </div>

          <h1 className="mx-auto max-w-2xl text-3xl font-extrabold tracking-tight text-[#120d26] dark:text-white sm:text-4xl">
            Commandez vos <span className="text-violet-600 dark:text-violet-400">abonnés, likes &amp; vues</span> en 30 secondes
          </h1>

          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-[#4b4466] dark:text-[#c7bfe3]">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
              Sans mot de passe
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
              Démarrage dès 2 min
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="size-4 text-violet-600 dark:text-violet-400" />
              Remboursement auto si annulée
            </span>
          </div>
        </section>
      )}

      {/* Tunnel d'achat express (seul élément affiché aux utilisateurs connectés) */}
      <section aria-label="Commander maintenant">
        <ExpressOrderFunnel
          services={services}
          initialPlatform={initialPlatform}
          initialServiceId={params.service}
          isAuthenticated={isAuthenticated}
          walletBalanceXof={Number(session.profile?.balance_xof ?? 0)}
          walletBalanceUsd={Number(session.profile?.balance_usd ?? 0)}
        />
      </section>

      {!isAuthenticated && (
        <div className="flex justify-center">
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 rounded-full border border-violet-200 bg-white/90 px-4 py-2 text-xs font-semibold text-violet-700 shadow-xs transition-colors hover:border-violet-400 hover:bg-violet-50 dark:border-violet-800/60 dark:bg-[#1e1830] dark:text-violet-300"
          >
            <Mail className="size-3.5" />
            Une question ? Contacter l&apos;équipe →
          </Link>
        </div>
      )}
    </main>
  );
}

export default function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ platform?: string; service?: string }>;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <NavbarServer />
      <HomeMain searchParams={searchParams} />
      <Footer />
    </div>
  );
}
