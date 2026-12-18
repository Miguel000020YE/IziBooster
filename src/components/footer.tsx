import Link from "next/link";
import { Rocket, ShieldCheck } from "lucide-react";
import { getCurrentUserWithProfile } from "@/lib/auth/session";

export async function Footer() {
  const session = await getCurrentUserWithProfile();

  // Le pied de page est réservé aux visiteurs non connectés
  if (session.user) {
    return null;
  }

  return (
    <footer className="mt-auto border-t border-violet-200/70 bg-white/90 backdrop-blur-md dark:border-violet-900/50 dark:bg-[#161126]/90">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-xl bg-violet-600 text-white shadow-sm shadow-violet-600/25">
              <Rocket className="size-4" />
            </div>
            <span className="font-extrabold tracking-tight text-[#120d26] dark:text-white">
              Izi<span className="text-violet-600 dark:text-violet-400">Booster</span>
            </span>
          </div>
          <p className="text-xs leading-relaxed text-[#625b7a] dark:text-[#c7bfe3]">
            Plateforme pensée pour l&apos;Afrique.
          </p>
          <p className="text-xs text-[#625b7a] dark:text-[#c7bfe3]">
            Support :{" "}
            <a
              href="mailto:roblonde@izibooster.site"
              className="font-semibold text-violet-700 hover:underline dark:text-violet-300"
            >
              roblonde@izibooster.site
            </a>
            {" · "}
            <Link
              href="/contact"
              className="font-semibold text-violet-700 hover:underline dark:text-violet-300"
            >
              Nous contacter →
            </Link>
          </p>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-violet-700 dark:text-violet-300">
            Sécurité &amp; Légal
          </p>
          <ul className="space-y-1.5 text-sm">
            <li>
              <Link
                href="/politique-de-confidentialite"
                className="text-[#5b5478] transition-colors hover:text-violet-700 dark:text-[#c7bfe3] dark:hover:text-white"
              >
                Politique de confidentialité
              </Link>
            </li>
            <li>
              <Link
                href="/conditions-utilisation"
                className="text-[#5b5478] transition-colors hover:text-violet-700 dark:text-[#c7bfe3] dark:hover:text-white"
              >
                Conditions d&apos;utilisation
              </Link>
            </li>
            <li>
              <Link
                href="/cgu"
                className="text-[#5b5478] transition-colors hover:text-violet-700 dark:text-[#c7bfe3] dark:hover:text-white"
              >
                CGU &amp; CGV
              </Link>
            </li>
            <li>
              <Link
                href="/politique-remboursement"
                className="text-[#5b5478] transition-colors hover:text-violet-700 dark:text-[#c7bfe3] dark:hover:text-white"
              >
                Politique de remboursement
              </Link>
            </li>
            <li>
              <Link
                href="/mentions-legales"
                className="text-[#5b5478] transition-colors hover:text-violet-700 dark:text-[#c7bfe3] dark:hover:text-white"
              >
                Mentions légales
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-violet-100 bg-[#faf8ff]/70 dark:border-violet-900/50 dark:bg-[#120d26]/80">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3.5 text-[11px] text-[#625b7a] dark:text-[#a59dc2] sm:px-6">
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
