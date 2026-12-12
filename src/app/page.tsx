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

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-14 px-4 py-8 sm:px-6 sm:py-12">
        {/* Hero 3D Noir & Violet */}
        <section className="card-3d relative overflow-hidden rounded-3xl p-6 sm:p-10">
          {/* Halo violet animé */}
          <div className="animate-glow-pulse pointer-events-none absolute -top-24 -right-24 size-80 rounded-full bg-violet-600/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 size-72 rounded-full bg-purple-700/20 blur-3xl" />

          <div className="relative grid items-center gap-8 lg:grid-cols-[1.25fr_0.9fr]">
            <div className="flex flex-col items-start gap-5">
              <Badge className="gap-1.5 border border-violet-400/40 bg-violet-500/15 px-3 py-1 text-violet-200 shadow-[0_0_20px_rgba(139,92,246,0.3)]">
                <Sparkles className="size-3.5 text-violet-400" />
                Panel SMM N°1 en Afrique de l&apos;Ouest • FCFA &amp; USD
              </Badge>

              <h1 className="bg-gradient-to-br from-white via-violet-100 to-violet-400 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent sm:text-5xl sm:leading-[1.08]">
                Boostez vos réseaux sociaux en 1 clic avec Mobile Money
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-violet-100/75 sm:text-lg">
                Followers, Likes, Vues et Membres sur TikTok, Instagram, Facebook,
                YouTube, Telegram et WhatsApp. Recharge instantanée et sécurisée par
                Wave, Orange Money, MTN MoMo, Moov et Carte via FeexPay.
              </p>

              {/* Boutons CTA 3D animés */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="#commander"
                  className="btn-shimmer inline-flex h-12 items-center gap-2 rounded-xl border border-violet-300/50 bg-gradient-to-b from-violet-500 via-violet-600 to-purple-700 px-6 text-sm font-bold text-white shadow-[0_5px_0_0_#4c1d95,0_14px_30px_-4px_rgba(139,92,246,0.7),inset_0_1px_0_rgba(255,255,255,0.35)] transition-all hover:-translate-y-0.5 hover:shadow-[0_7px_0_0_#4c1d95,0_18px_36px_-4px_rgba(168,85,247,0.85)] active:translate-y-[3px] active:shadow-[0_1px_0_0_#4c1d95]"
                >
                  <Zap className="size-4" />
                  Lancer un boost
                </Link>
                <Link
                  href="/tarifs"
                  className="inline-flex h-12 items-center gap-2 rounded-xl border border-violet-500/35 bg-[#130e26]/90 px-5 text-sm font-semibold text-violet-100 shadow-[0_4px_0_0_#1e133d,inset_0_1px_0_rgba(255,255,255,0.1)] transition-all hover:-translate-y-0.5 hover:border-violet-400/70 hover:bg-[#1b1435] hover:text-white active:translate-y-[2px] active:shadow-[0_1px_0_0_#1e133d]"
                >
                  Voir tous les tarifs
                  <ArrowRight className="size-4" />
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {PAYMENT_METHODS.map((m) => (
                  <Badge
                    key={m.id}
                    variant="outline"
                    className="border-violet-500/30 bg-[#120e24]/80 px-2.5 py-1 text-xs text-violet-200"
                  >
                    {m.label}
                  </Badge>
                ))}
                <Badge className="border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-300">
                  Propulsé par FeexPay
                </Badge>
              </div>

              <div className="grid w-full gap-3 border-t border-violet-500/20 pt-4 sm:grid-cols-3">
                <div className="flex items-center gap-2 text-xs font-medium text-violet-200/85">
                  <CheckCircle2 className="size-4 shrink-0 text-emerald-400" />
                  Démarrage dès 2 min
                </div>
                <div className="flex items-center gap-2 text-xs font-medium text-violet-200/85">
                  <CheckCircle2 className="size-4 shrink-0 text-emerald-400" />
                  Remboursement auto
                </div>
                <div className="flex items-center gap-2 text-xs font-medium text-violet-200/85">
                  <CheckCircle2 className="size-4 shrink-0 text-emerald-400" />
                  7% parrainage à vie
                </div>
              </div>
            </div>

            {/* Vitrine Carte 3D flottante (responsive) */}
            <div className="perspective-3d">
              <div className="lg:tilt-3d-card relative mx-auto max-w-sm space-y-4">
                <div className="card-3d animate-float-3d rounded-2xl border border-violet-400/35 p-5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-300">
                      <Wallet className="size-4 text-violet-400" />
                      Portefeuille IziBooster
                    </span>
                    <Badge className="border-emerald-400/30 bg-emerald-500/15 text-emerald-300">
                      FeexPay Live
                    </Badge>
                  </div>
                  <p className="mt-3 bg-gradient-to-r from-white to-violet-300 bg-clip-text text-3xl font-extrabold text-transparent">
                    25 000 FCFA
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Prêt pour commandes instantanées 24/7
                  </p>

                  <div className="mt-5 space-y-2.5 rounded-xl border border-violet-500/25 bg-[#090612]/90 p-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                        <PlatformIcon platform="tiktok" className="size-3.5 text-violet-300" />
                        TikTok Followers HQ
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-400">
                        <TrendingUp className="size-3.5" />
                        84%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-violet-950">
                      <div className="h-full w-[84%] rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 shadow-[0_0_12px_rgba(168,85,247,0.9)]" />
                    </div>
                    <p className="text-[11px] text-violet-300/75">
                      +2 100 / 2 500 livrés automatiquement
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-1.5 rounded-xl border border-violet-500/15 bg-[#0c0818]/80 px-3 py-2">
                    <span className="text-[11px] text-muted-foreground">
                      Réseaux supportés
                    </span>
                    <div className="flex items-center gap-1.5 text-violet-300">
                      {SMM_PLATFORMS.slice(0, 6).map((p) => (
                        <PlatformIcon key={p.id} platform={p.id} className="size-3.5" />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Tunnel d'achat express Guest Friendly */}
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
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="bg-gradient-to-r from-white to-violet-300 bg-clip-text text-2xl font-bold tracking-tight text-transparent">
                Comment ça marche en 3 étapes ?
              </h2>
              <p className="text-sm text-muted-foreground">
                Lancez votre première campagne en moins d&apos;une minute.
              </p>
            </div>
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
                      <span className="inline-flex w-fit rounded-lg border border-violet-500/40 bg-violet-500/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-widest text-violet-300">
                        Étape {step.num}
                      </span>
                      <span className="flex size-8 items-center justify-center rounded-xl border border-violet-400/25 bg-violet-500/10 text-violet-300">
                        <Icon className="size-4" />
                      </span>
                    </div>
                    <CardTitle className="pt-2 text-base text-white">
                      {step.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm leading-relaxed text-muted-foreground">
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
              <div className="mb-1 flex size-9 items-center justify-center rounded-xl border border-violet-400/30 bg-violet-500/15 text-violet-300">
                <CreditCard className="size-4" />
              </div>
              <CardTitle className="text-base text-white">
                Wallet Mobile Money
              </CardTitle>
              <CardDescription>
                Crédit instantané en FCFA (XOF) ou USD.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-sm leading-relaxed text-muted-foreground">
              Payez par Wave, Orange Money, MTN MoMo, Moov ou carte bancaire avec FeexPay.
              Vos fonds restent disponibles pour commander en 1 clic.
            </CardContent>
          </Card>

          <Card className="card-3d-hover">
            <CardHeader>
              <div className="mb-1 flex size-9 items-center justify-center rounded-xl border border-emerald-400/30 bg-emerald-500/15 text-emerald-300">
                <ShieldCheck className="size-4" />
              </div>
              <CardTitle className="text-base text-white">
                Remboursement &amp; Refill auto
              </CardTitle>
              <CardDescription>
                Protection complète sur chaque commande.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-sm leading-relaxed text-muted-foreground">
              Toute commande annulée ou partielle est automatiquement remboursée
              sur votre solde. Bouton Refill en 1 clic sur les services garantis.
            </CardContent>
          </Card>

          <Card className="card-3d-hover">
            <CardHeader>
              <div className="mb-1 flex size-9 items-center justify-center rounded-xl border border-fuchsia-400/30 bg-fuchsia-500/15 text-fuchsia-300">
                <Users className="size-4" />
              </div>
              <CardTitle className="text-base text-white">
                Affiliation 7% à vie
              </CardTitle>
              <CardDescription>
                Gagnez des commissions sur vos filleuls.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-sm leading-relaxed text-muted-foreground">
              Partagez votre lien de parrainage unique et recevez 7% de chaque
              recharge effectuée par vos filleuls directement dans votre wallet.
            </CardContent>
          </Card>
        </section>

        {/* Pages Services SEO populaires */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="bg-gradient-to-r from-white to-violet-300 bg-clip-text text-2xl font-bold tracking-tight text-transparent">
                Nos services les plus demandés
              </h2>
              <p className="text-sm text-muted-foreground">
                Accédez directement aux pages dédiées par plateforme et objectif.
              </p>
            </div>
            <Link
              href="/tarifs"
              className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/30 bg-violet-500/10 px-3 py-1.5 text-sm font-semibold text-violet-300 transition-colors hover:bg-violet-500/20 hover:text-white"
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
                  <Badge className="mb-2.5 gap-1.5 border border-violet-500/35 bg-violet-500/15 uppercase text-violet-200">
                    <PlatformIcon platform={page.platform} className="size-3" />
                    {page.platform}
                  </Badge>
                  <p className="font-semibold leading-snug text-white transition-colors group-hover:text-violet-300">
                    {page.metaTitle.split("|")[0].trim()}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors group-hover:text-violet-200">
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
