import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowRight, ChevronRight, HelpCircle } from "lucide-react";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { NavbarServer } from "@/components/navbar-server";
import { ExpressOrderFunnel } from "@/components/order/express-order-funnel";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentUserWithProfile } from "@/lib/auth/session";
import {
  FALLBACK_SERVICES,
  SEO_SERVICE_PAGES,
} from "@/lib/catalog/fallback-services";

const BASE_URL =
  process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
  "https://www.izibooster.site";

export function generateStaticParams() {
  return SEO_SERVICE_PAGES.map((item) => ({
    platform: item.platform,
    serviceSlug: item.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ platform: string; serviceSlug: string }>;
}): Promise<Metadata> {
  const { platform, serviceSlug } = await params;
  const page = SEO_SERVICE_PAGES.find(
    (p) => p.platform === platform && p.slug === serviceSlug
  );

  if (!page) {
    return { title: "Service introuvable" };
  }

  const canonical = `${BASE_URL}/services/${page.platform}/${page.slug}`;

  return {
    title: page.metaTitle,
    description: page.metaDescription,
    alternates: {
      canonical,
    },
    openGraph: {
      title: page.metaTitle,
      description: page.metaDescription,
      url: canonical,
      siteName: "IziBooster",
      locale: "fr_FR",
      type: "website",
    },
  };
}

async function PreselectedFunnel({
  platform,
  serviceId,
}: {
  platform: (typeof SEO_SERVICE_PAGES)[number]["platform"];
  serviceId: string;
}) {
  const session = await getCurrentUserWithProfile();
  return (
    <ExpressOrderFunnel
      services={FALLBACK_SERVICES}
      initialPlatform={platform}
      initialServiceId={serviceId}
      isAuthenticated={Boolean(session.user)}
    />
  );
}

export default async function SeoServicePage({
  params,
}: {
  params: Promise<{ platform: string; serviceSlug: string }>;
}) {
  const { platform, serviceSlug } = await params;
  const page = SEO_SERVICE_PAGES.find(
    (p) => p.platform === platform && p.slug === serviceSlug
  );

  if (!page) {
    notFound();
  }

  const canonical = `${BASE_URL}/services/${page.platform}/${page.slug}`;

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Accueil",
        item: BASE_URL,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: page.platform.toUpperCase(),
        item: `${BASE_URL}/services/${page.platform}/${page.slug}`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: page.h1,
        item: canonical,
      },
    ],
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: page.faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };

  const relatedPages = SEO_SERVICE_PAGES.filter((p) => p.slug !== page.slug).slice(
    0,
    4
  );

  return (
    <div className="flex min-h-screen flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <Suspense fallback={<Navbar />}>
        <NavbarServer />
      </Suspense>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-4 py-8 sm:px-6 sm:py-12">
        {/* Fil d'Ariane */}
        <nav
          aria-label="Fil d'Ariane"
          className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
        >
          <Link href="/" className="hover:text-foreground">
            Accueil
          </Link>
          <ChevronRight className="size-3.5" />
          <span className="uppercase">{page.platform}</span>
          <ChevronRight className="size-3.5" />
          <span className="font-medium text-foreground">{page.slug}</span>
        </nav>

        {/* En-tête SEO */}
        <section className="space-y-4">
          <Badge variant="secondary" className="uppercase">
            Service {page.platform} • Paiement Mobile Money
          </Badge>
          <h1 className="max-w-3xl text-3xl font-bold tracking-tight sm:text-4xl">
            {page.h1}
          </h1>
          <p className="max-w-2xl text-base text-muted-foreground">
            {page.intro}
          </p>
        </section>

        {/* Tunnel d'achat pré-rempli */}
        <section>
          <Suspense
            fallback={
              <ExpressOrderFunnel
                services={FALLBACK_SERVICES}
                initialPlatform={page.platform}
                initialServiceId={page.serviceId}
                isAuthenticated={false}
              />
            }
          >
            <PreselectedFunnel
              platform={page.platform}
              serviceId={page.serviceId}
            />
          </Suspense>
        </section>

        {/* FAQ structurée */}
        <section className="space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight">
            <HelpCircle className="size-5 text-primary" />
            Questions fréquentes
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            {page.faqs.map((faq) => (
              <Card key={faq.question}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{faq.question}</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  {faq.answer}
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Maillage interne SEO */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold">Autres services populaires</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {relatedPages.map((rel) => (
              <Link
                key={rel.slug}
                href={`/services/${rel.platform}/${rel.slug}`}
                className="card-3d card-3d-hover rounded-2xl p-4 text-sm"
              >
                <p className="font-semibold text-[#120d26]">
                  {rel.metaTitle.split("|")[0].trim()}
                </p>
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-violet-700">
                  Découvrir <ArrowRight className="size-3" />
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
