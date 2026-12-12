import { Suspense } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tag,
  Zap,
} from "lucide-react";
import { FaqAccordion } from "@/components/faq-accordion";
import { Footer } from "@/components/footer";
import { PlatformIcon } from "@/components/icons/platform-icon";
import { Navbar } from "@/components/navbar";
import { NavbarServer } from "@/components/navbar-server";
import { ExpressOrderFunnel } from "@/components/order/express-order-funnel";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getCurrentUserWithProfile } from "@/lib/auth/session";
import {
  FALLBACK_SERVICES,
  SEO_SERVICE_PAGES,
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

          <p className="mx-auto max-w-xl text-sm text-[#5b5478] sm:text-base">
            Choisissez votre réseau social, collez votre lien public et payez par
            Wave, Orange Money, MTN MoMo, Moov ou Carte bancaire.
          </p>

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

        {/* Comment ça marche (3 cartes simples) */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-violet-600">
                MODE D&apos;EMPLOI
              </p>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#120d26]">
                Comment ça marche ?
              </h2>
            </div>
            <Link
              href="/tarifs"
              className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-violet-700 hover:border-violet-400 hover:bg-violet-50"
            >
              <Tag className="size-3.5" />
              Voir la grille des tarifs
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {[
              {
                num: "01",
                icon: Zap,
                title: "Sélectionnez & collez le lien",
                desc: "Choisissez le réseau, le service souhaité puis collez le lien public de votre profil ou vidéo.",
              },
              {
                num: "02",
                icon: Smartphone,
                title: "Rechargez par Mobile Money",
                desc: "Wave, Orange Money, MTN MoMo, Moov Money ou Carte via FeexPay en FCFA ou USD.",
              },
              {
                num: "03",
                icon: Activity,
                title: "Suivez votre livraison",
                desc: "Livraison automatisée 24/7 avec barre de progression, garantie Refill et remboursement auto.",
              },
            ].map((step) => {
              const Icon = step.icon;
              return (
                <Card key={step.num} className="card-3d-hover">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex w-fit rounded-full border border-violet-200 bg-violet-50 px-3 py-0.5 text-[11px] font-bold uppercase tracking-widest text-violet-700">
                        Étape {step.num}
                      </span>
                      <span className="flex size-8 items-center justify-center rounded-full bg-violet-600 text-white">
                        <Icon className="size-4" />
                      </span>
                    </div>
                    <CardTitle className="pt-2 text-base font-bold text-[#120d26]">
                      {step.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm leading-relaxed text-[#5b5478]">
                    {step.desc}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* FAQ claire façon Exo Booster */}
        <FaqAccordion />

        {/* Services populaires (liens rapides) */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-violet-600">
                ACCÈS DIRECT
              </p>
              <h2 className="mt-1 text-xl font-extrabold tracking-tight text-[#120d26]">
                Services les plus populaires
              </h2>
            </div>
            <Link
              href="/tarifs"
              className="inline-flex items-center gap-1 text-xs font-semibold text-violet-700 hover:underline"
            >
              Tout voir <ArrowRight className="size-3.5" />
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {SEO_SERVICE_PAGES.slice(0, 8).map((page) => (
              <Link
                key={page.slug}
                href={`/services/${page.platform}/${page.slug}`}
                className="card-3d card-3d-hover group flex flex-col justify-between rounded-2xl p-4"
              >
                <div>
                  <Badge className="mb-2 gap-1.5 rounded-full border border-violet-200 bg-violet-50 uppercase text-violet-700">
                    <PlatformIcon platform={page.platform} className="size-3" />
                    {page.platform}
                  </Badge>
                  <p className="text-sm font-semibold leading-snug text-[#120d26] group-hover:text-violet-700">
                    {page.metaTitle.split("|")[0].trim()}
                  </p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#625b7a] group-hover:text-violet-700">
                  Commander
                  <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
