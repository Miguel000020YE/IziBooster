import Link from "next/link";
import { Rocket } from "lucide-react";
import { SEO_SERVICE_PAGES } from "@/lib/catalog/fallback-services";
import { PAYMENT_METHODS } from "@/lib/constants/platforms";
import { Badge } from "@/components/ui/badge";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-violet-500/20 bg-[#05040a]/90 backdrop-blur-md">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-xl border border-violet-400/40 bg-gradient-to-br from-violet-500 to-purple-700 text-white shadow-[0_3px_12px_rgba(139,92,246,0.5)]">
              <Rocket className="size-4" />
            </div>
            <span className="bg-gradient-to-r from-white to-violet-200 bg-clip-text font-bold tracking-tight text-transparent">
              IziBooster
            </span>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Plateforme SaaS SMM automatisée pour l&apos;Afrique de l&apos;Ouest
            (Sénégal, Côte d&apos;Ivoire, Bénin, Togo). Tarifs en FCFA (XOF) et USD.
          </p>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-violet-300/80">
            Services Populaires
          </p>
          <ul className="space-y-1.5 text-sm">
            {SEO_SERVICE_PAGES.slice(0, 4).map((page) => (
              <li key={page.slug}>
                <Link
                  href={`/services/${page.platform}/${page.slug}`}
                  className="text-muted-foreground transition-colors hover:text-violet-300"
                >
                  {page.metaTitle.split("|")[0].trim()}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-violet-300/80">
            Plateforme
          </p>
          <ul className="space-y-1.5 text-sm">
            <li>
              <Link
                href="/tarifs"
                className="text-muted-foreground transition-colors hover:text-violet-300"
              >
                Tarifs &amp; Catalogue
              </Link>
            </li>
            <li>
              <Link
                href="/#commander"
                className="text-muted-foreground transition-colors hover:text-violet-300"
              >
                Commander en 1 clic
              </Link>
            </li>
            <li>
              <Link
                href="/dashboard"
                className="text-muted-foreground transition-colors hover:text-violet-300"
              >
                Tableau de bord &amp; Portefeuille
              </Link>
            </li>
            <li>
              <Link
                href="/inscription"
                className="text-muted-foreground transition-colors hover:text-violet-300"
              >
                Programme d&apos;affiliation (7%)
              </Link>
            </li>
            <li>
              <Link
                href="/connexion"
                className="text-muted-foreground transition-colors hover:text-violet-300"
              >
                Espace Client
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-violet-300/80">
            Moyens de paiement
          </p>
          <div className="flex flex-wrap gap-1.5">
            {PAYMENT_METHODS.map((m) => (
              <Badge
                key={m.id}
                variant="outline"
                className="border-violet-500/30 bg-violet-500/10 text-[11px] text-violet-200"
              >
                {m.label}
              </Badge>
            ))}
          </div>
          <p className="pt-2 text-[11px] text-muted-foreground">
            © 2026 IziBooster. Tous droits réservés.
          </p>
        </div>
      </div>
    </footer>
  );
}
