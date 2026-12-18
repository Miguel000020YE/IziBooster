import Link from "next/link";
import { ArrowRight, Lock, ShieldCheck } from "lucide-react";
import { Footer } from "@/components/footer";
import { NavbarServer } from "@/components/navbar-server";
import { Badge } from "@/components/ui/badge";

export interface LegalSection {
  title: string;
  paragraphs: string[];
  bullets?: string[];
}

interface LegalPageLayoutProps {
  activePath:
    | "/politique-de-confidentialite"
    | "/conditions-utilisation"
    | "/cgu"
    | "/politique-remboursement"
    | "/mentions-legales";
  badgeLabel: string;
  title: string;
  subtitle: string;
  lastUpdated?: string;
  sections: LegalSection[];
}

const LEGAL_NAV_LINKS: Array<{
  href: LegalPageLayoutProps["activePath"];
  label: string;
}> = [
  { href: "/politique-de-confidentialite", label: "Confidentialité" },
  { href: "/conditions-utilisation", label: "Conditions d'utilisation" },
  { href: "/cgu", label: "CGU & CGV" },
  { href: "/politique-remboursement", label: "Remboursements" },
  { href: "/mentions-legales", label: "Mentions légales" },
];

export function LegalPageLayout({
  activePath,
  badgeLabel,
  title,
  subtitle,
  lastUpdated = "13 décembre 2026",
  sections,
}: LegalPageLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <NavbarServer />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <div className="mb-8 space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#625b7a] dark:text-[#b8b0d4]">
            <Link href="/" className="hover:text-violet-700 hover:underline dark:hover:text-violet-300">
              Accueil
            </Link>
            <span>/</span>
            <span className="font-medium text-[#120d26] dark:text-white">{title}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge className="gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-800 dark:border-violet-700/60 dark:bg-violet-950/60 dark:text-violet-200">
              <ShieldCheck className="size-3.5 text-violet-600 dark:text-violet-300" />
              {badgeLabel}
            </Badge>
            <Badge
              variant="outline"
              className="gap-1.5 rounded-full border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-700/60 dark:bg-emerald-950/60 dark:text-emerald-300"
            >
              <Lock className="size-3" />
              Connexion HTTPS sécurisée
            </Badge>
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-[#120d26] dark:text-white sm:text-4xl">
            {title}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#5b5478] dark:text-[#c7bfe3] sm:text-base">
            {subtitle}
          </p>
          <p className="text-xs font-medium text-[#625b7a] dark:text-[#b8b0d4]">
            Dernière mise à jour : {lastUpdated} • Domaine officiel :{" "}
            <span className="font-semibold text-violet-700 dark:text-violet-300">
              www.izibooster.site
            </span>
          </p>

          <nav
            aria-label="Documents légaux IziBooster"
            className="flex flex-wrap gap-2 pt-2"
          >
            {LEGAL_NAV_LINKS.map((item) => {
              const active = item.href === activePath;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "border-violet-600 bg-violet-600 text-white shadow-xs"
                      : "border-violet-200 bg-white text-[#5b5478] hover:border-violet-400 hover:bg-violet-50 hover:text-violet-800 dark:border-violet-800/60 dark:bg-card dark:text-[#d8d1f0] dark:hover:bg-[#221b38]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-5">
          {sections.map((section, idx) => (
            <section
              key={section.title}
              className="rounded-2xl border border-violet-200/80 bg-white p-5 shadow-xs dark:border-violet-800/50 dark:bg-card sm:p-6"
            >
              <h2 className="mb-3 flex items-center gap-2.5 text-lg font-bold text-[#120d26] dark:text-white">
                <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-violet-100 text-xs font-extrabold text-violet-700 dark:bg-violet-950/70 dark:text-violet-300">
                  {idx + 1}
                </span>
                {section.title}
              </h2>
              <div className="space-y-3 text-sm leading-relaxed text-[#4f4868] dark:text-[#c7bfe3]">
                {section.paragraphs.map((paragraph, pIdx) => (
                  <p key={pIdx}>{paragraph}</p>
                ))}
                {section.bullets && section.bullets.length > 0 && (
                  <ul className="list-disc space-y-1.5 pl-5 text-[#4f4868] dark:text-[#c7bfe3]">
                    {section.bullets.map((bullet, bIdx) => (
                      <li key={bIdx}>{bullet}</li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          ))}
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-violet-200 bg-[#faf8ff] p-5 dark:border-violet-800/50 dark:bg-card sm:flex-row sm:items-center sm:p-6">
          <div className="space-y-1">
            <p className="text-sm font-bold text-[#120d26] dark:text-white">
              Une question sur la sécurité ou vos données ?
            </p>
            <p className="text-xs text-[#5b5478] dark:text-[#c7bfe3]">
              Contactez notre équipe à{" "}
              <a
                href="mailto:roblonde@izibooster.site"
                className="font-semibold text-violet-700 hover:underline dark:text-violet-300"
              >
                roblonde@izibooster.site
              </a>{" "}
              ou depuis notre{" "}
              <Link
                href="/contact"
                className="font-semibold text-violet-700 hover:underline dark:text-violet-300"
              >
                formulaire de contact
              </Link>
              .
            </p>
          </div>
          <Link
            href="/contact"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-violet-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-violet-700"
          >
            Nous contacter
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
