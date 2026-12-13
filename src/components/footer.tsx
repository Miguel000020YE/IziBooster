import Link from "next/link";
import { Lock, Rocket, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SEO_SERVICE_PAGES } from "@/lib/catalog/fallback-services";
import { PAYMENT_METHODS } from "@/lib/constants/platforms";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-violet-200/70 bg-white/90 backdrop-blur-md">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-5">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-xl bg-violet-600 text-white shadow-sm shadow-violet-600/25">
              <Rocket className="size-4" />
            </div>
            <span className="font-extrabold tracking-tight text-[#120d26]">
              Izi<span className="text-violet-600">Booster</span>
            </span>
          </div>
          <p className="text-xs leading-relaxed text-[#625b7a]">
            Plateforme SaaS SMM automatisée pour l&apos;Afrique de l&apos;Ouest
            (Bénin, Côte d&apos;Ivoire, Sénégal, Togo). Tarifs en FCFA (XOF) et USD.
          </p>
          <p className="text-xs text-[#625b7a]">
            Support :{" "}
            <a
              href="mailto:support@izibooster.site"
              className="font-semibold text-violet-700 hover:underline"
            >
              support@izibooster.site
            </a>
          </p>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-violet-700">
            Services Populaires
          </p>
          <ul className="space-y-1.5 text-sm">
            {SEO_SERVICE_PAGES.slice(0, 4).map((page) => (
              <li key={page.slug}>
                <Link
                  href={`/services/${page.platform}/${page.slug}`}
                  className="text-[#5b5478] transition-colors hover:text-violet-700"
                >
                  {page.metaTitle.split("|")[0].trim()}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-violet-700">
            Plateforme
          </p>
          <ul className="space-y-1.5 text-sm">
            <li>
              <Link
                href="/tarifs"
                className="text-[#5b5478] transition-colors hover:text-violet-700"
              >
                Tarifs &amp; Catalogue
              </Link>
            </li>
            <li>
              <Link
                href="/#commander"
                className="text-[#5b5478] transition-colors hover:text-violet-700"
              >
                Commander en 1 clic
              </Link>
            </li>
            <li>
              <Link
                href="/dashboard"
                className="text-[#5b5478] transition-colors hover:text-violet-700"
              >
                Tableau de bord &amp; Portefeuille
              </Link>
            </li>
            <li>
              <Link
                href="/inscription"
                className="text-[#5b5478] transition-colors hover:text-violet-700"
              >
                Programme d&apos;affiliation (7%)
              </Link>
            </li>
            <li>
              <Link
                href="/connexion"
                className="text-[#5b5478] transition-colors hover:text-violet-700"
              >
                Espace Client
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-violet-700">
            Sécurité &amp; Légal
          </p>
          <ul className="space-y-1.5 text-sm">
            <li>
              <Link
                href="/politique-de-confidentialite"
                className="text-[#5b5478] transition-colors hover:text-violet-700"
              >
                Politique de confidentialité
              </Link>
            </li>
            <li>
              <Link
                href="/conditions-utilisation"
                className="text-[#5b5478] transition-colors hover:text-violet-700"
              >
                Conditions d&apos;utilisation
              </Link>
            </li>
            <li>
              <Link
                href="/cgu"
                className="text-[#5b5478] transition-colors hover:text-violet-700"
              >
                CGU &amp; CGV
              </Link>
            </li>
            <li>
              <Link
                href="/politique-remboursement"
                className="text-[#5b5478] transition-colors hover:text-violet-700"
              >
                Politique de remboursement
              </Link>
            </li>
            <li>
              <Link
                href="/mentions-legales"
                className="text-[#5b5478] transition-colors hover:text-violet-700"
              >
                Mentions légales
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-violet-700">
            Moyens de paiement
          </p>
          <div className="flex flex-wrap gap-1.5">
            {PAYMENT_METHODS.map((m) => (
              <Badge
                key={m.id}
                variant="outline"
                className="border-violet-200 bg-violet-50 text-[11px] text-violet-800"
              >
                {m.label}
              </Badge>
            ))}
          </div>
          <p className="flex items-center gap-1.5 pt-2 text-[11px] font-medium text-emerald-700">
            <Lock className="size-3.5 shrink-0" />
            Paiements chiffrés SSL/HTTPS
          </p>
        </div>
      </div>

      <div className="border-t border-violet-100 bg-[#faf8ff]/70">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3.5 text-[11px] text-[#625b7a] sm:px-6">
          <p>© 2026 IziBooster (www.izibooster.site). Tous droits réservés.</p>
          <p className="flex items-center gap-1.5">
            <ShieldCheck className="size-3.5 text-emerald-600" />
            Aucun mot de passe de vos réseaux sociaux n&apos;est jamais demandé.
          </p>
        </div>
      </div>
    </footer>
  );
}
