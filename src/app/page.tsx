import { Suspense } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
  Zap,
} from "lucide-react";
import { Footer } from "@/components/footer";
import { PlatformIcon } from "@/components/icons/platform-icon";
import { Navbar } from "@/components/navbar";
import { NavbarServer } from "@/components/navbar-server";
import { ExpressOrderFunnel } from "@/components/order/express-order-funnel";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getCurrentUserWithProfile } from "@/lib/auth/session";
import {
  FALLBACK_SERVICES,
  SEO_SERVICE_PAGES,
  type PublicService,
} from "@/lib/catalog/fallback-services";
import { PAYMENT_METHODS, SMM_PLATFORMS } from "@/lib/constants/platforms";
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

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-12 px-4 py-8 sm:px-6 sm:py-10">
        {/* Hero épuré Blanc & Violet */}
        <section className="card-3d relative overflow-hidden rounded-3xl p-6 sm:p-10">
          <div className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-violet-200/45 blur-3xl" />

          <div className="relative grid items-center gap-8 lg:grid-cols-[1.25fr_0.9fr]">
            <div className="flex flex-col items-start gap-4">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-violet-600">
                <Sparkles className="size-3.5" />
                Panel SMM Afrique de l&apos;Ouest • FCFA &amp; USD
              </span>

              <h1 className="text-3xl font-extrabold tracking-tight text-[#120d26] sm:text-5xl sm:leading-[1.08]">
                Boostez vos réseaux sociaux en{" "}
                <span className="text-violet-600">1 clic</span> avec Mobile Money
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-[#5b5478] sm:text-lg">
                Followers, Likes, Vues et Membres sur TikTok, Instagram, Facebook,
                YouTube, Telegram et WhatsApp. Recharge instantanée et sécurisée par
                Wave, Orange Money, MTN MoMo, Moov et Carte via FeexPay.
              </p>

              {/* Boutons CTA épurés */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="#commander"
                  className="btn-shimmer inline-flex h-11 items-center gap-2 rounded-full bg-violet-600 px-6 text-sm font-bold text-white shadow-md shadow-violet-600/25 transition-all hover:bg-violet-700 active:scale-[0.98]"
                >
                  <Zap className="size-4" />
                  Lancer un boost
                </Link>
                <Link
                  href="/tarifs"
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-violet-200 bg-white px-5 text-sm font-semibold text-[#120d26] transition-all hover:border-violet-400 hover:bg-violet-50 hover:text-violet-800"
                >
                  Voir tous les tarifs
                  <ArrowRight className="size-4" />
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {PAYMENT_METHODS.map((m) => (
                  <Badge
                    key={m.id}
                    variant="outline"
                    className="rounded-full border-violet-200 bg-[#faf8ff] px-3 py-1 text-xs font-medium text-[#3b2678]"
                  >
                    {m.label}
                  </Badge>
                ))}
                <Badge className="rounded-full border border-violet-300 bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
                  Propulsé par FeexPay
                </Badge>
              </div>

              <div className="grid w-full gap-3 border-t border-violet-100 pt-4 sm:grid-cols-3">
                <div className="flex items-center gap-2 text-xs font-medium text-[#4b4466]">
                  <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                  Démarrage dès 2 min
                </div>
                <div className="flex items-center gap-2 text-xs font-medium text-[#4b4466]">
                  <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                  Remboursement auto
                </div>
                <div className="flex items-center gap-2 text-xs font-medium text-[#4b4466]">
                  <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                  7% parrainage à vie
                </div>
              </div>
            </div>

            {/* Carte Portefeuille épurée Blanc & Violet */}
            <div>
              <div className="mx-auto max-w-sm rounded-2xl border border-violet-200 bg-white p-5 shadow-[0_18px_40px_-18px_rgba(124,58,237,0.22)]">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-700">
                    <Wallet className="size-4 text-violet-600" />
                    Portefeuille IziBooster
                  </span>
                  <Badge className="rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700">
                    FeexPay Live
                  </Badge>
                </div>
                <p className="mt-3 text-3xl font-extrabold tracking-tight text-[#120d26]">
                  25 000 <span className="text-violet-600">FCFA</span>
                </p>
                <p className="mt-1 text-xs text-[#625b7a]">
                  Prêt pour commandes instantanées 24/7
                </p>

                <div className="mt-5 space-y-2.5 rounded-xl border border-violet-100 bg-[#faf8ff] p-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#120d26]">
                      <PlatformIcon platform="tiktok" className="size-3.5 text-violet-600" />
                      TikTok Followers HQ
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
                      <TrendingUp className="size-3.5" />
                      84%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-violet-100">
                    <div className="h-full w-[84%] rounded-full bg-gradient-to-r from-violet-600 to-purple-500" />
                  </div>
                  <p className="text-[11px] text-[#625b7a]">
                    +2 100 / 2 500 livrés automatiquement
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between gap-1.5 rounded-xl border border-violet-100 bg-white px-3 py-2">
                  <span className="text-[11px] font-medium text-[#625b7a]">
                    Réseaux supportés
                  </span>
                  <div className="flex items-center gap-1.5 text-violet-600">
                    {SMM_PLATFORMS.slice(0, 6).map((p) => (
                      <PlatformIcon key={p.id} platform={p.id} className="size-3.5" />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Tunnel d'achat express */}
        <section aria-label="Tunnel de commande express">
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

        {/* Comment ça marche en 3 étapes */}
        <section className="space-y-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-violet-600">
              PROCESSUS SIMPLE
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#120d26]">
              Comment ça marche en 3 étapes ?
            </h2>
            <p className="text-sm text-[#625b7a]">
              Lancez votre première campagne en moins d&apos;une minute.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              {
                num: "01",
                icon: Zap,
                title: "Choisissez votre service",
                desc: "Sélectionnez votre réseau social, collez votre lien public et ajustez la quantité.",
              },
              {
                num: "02",
                icon: Smartphone,
                title: "Rechargez via FeexPay",
                desc: "Wave, Orange Money, MTN MoMo, Moov Money ou Carte en FCFA (XOF) et USD.",
              },
              {
                num: "03",
                icon: Activity,
                title: "Suivez en temps réel",
                desc: "Livraison automatisée 24/7 avec barre de progression et garantie Refill.",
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
                      <span className="flex size-8 items-center justify-center rounded-full bg-violet-600 text-white shadow-xs">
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

        {/* Avantages clés */}
        <section className="grid gap-4 md:grid-cols-3">
          <Card className="card-3d-hover">
            <CardHeader>
              <div className="mb-1 flex size-9 items-center justify-center rounded-full bg-violet-100 text-violet-700">
                <CreditCard className="size-4" />
              </div>
              <CardTitle className="text-base font-bold text-[#120d26]">
                Wallet Mobile Money
              </CardTitle>
              <CardDescription>
                Crédit instantané en FCFA (XOF) ou USD.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-sm leading-relaxed text-[#5b5478]">
              Payez par Wave, Orange Money, MTN MoMo, Moov ou carte bancaire avec FeexPay.
              Vos fonds restent disponibles pour commander en 1 clic.
            </CardContent>
          </Card>

          <Card className="card-3d-hover">
            <CardHeader>
              <div className="mb-1 flex size-9 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <ShieldCheck className="size-4" />
              </div>
              <CardTitle className="text-base font-bold text-[#120d26]">
                Remboursement &amp; Refill auto
              </CardTitle>
              <CardDescription>
                Protection complète sur chaque commande.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-sm leading-relaxed text-[#5b5478]">
              Toute commande annulée ou partielle est automatiquement remboursée
              sur votre solde. Bouton Refill en 1 clic sur les services garantis.
            </CardContent>
          </Card>

          <Card className="card-3d-hover">
            <CardHeader>
              <div className="mb-1 flex size-9 items-center justify-center rounded-full bg-purple-100 text-purple-700">
                <Users className="size-4" />
              </div>
              <CardTitle className="text-base font-bold text-[#120d26]">
                Affiliation 7% à vie
              </CardTitle>
              <CardDescription>
                Gagnez des commissions sur vos filleuls.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-sm leading-relaxed text-[#5b5478]">
              Partagez votre lien de parrainage unique et recevez 7% de chaque
              recharge effectuée par vos filleuls directement dans votre wallet.
            </CardContent>
          </Card>
        </section>

        {/* Pages Services SEO populaires */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-violet-600">
                CATALOGUE POPULAIRE
              </p>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#120d26]">
                Nos services les plus demandés
              </h2>
              <p className="text-sm text-[#625b7a]">
                Accédez directement aux pages dédiées par plateforme et objectif.
              </p>
            </div>
            <Link
              href="/tarifs"
              className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-white px-4 py-1.5 text-sm font-semibold text-violet-700 transition-colors hover:border-violet-400 hover:bg-violet-50"
            >
              <Zap className="size-4" />
              Tout le catalogue
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {SEO_SERVICE_PAGES.map((page) => (
              <Link
                key={page.slug}
                href={`/services/${page.platform}/${page.slug}`}
                className="card-3d card-3d-hover group flex flex-col justify-between rounded-2xl p-4"
              >
                <div>
                  <Badge className="mb-2.5 gap-1.5 rounded-full border border-violet-200 bg-violet-50 uppercase text-violet-700">
                    <PlatformIcon platform={page.platform} className="size-3" />
                    {page.platform}
                  </Badge>
                  <p className="font-semibold leading-snug text-[#120d26] transition-colors group-hover:text-violet-700">
                    {page.metaTitle.split("|")[0].trim()}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#625b7a] transition-colors group-hover:text-violet-700">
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
