"use client";

import * as React from "react";
import { ChevronDown, HelpCircle } from "lucide-react";

export const FAQS = [
  {
    q: "Combien de temps faut-il pour recevoir mes abonnés, likes ou vues ?",
    a: "La plupart des services démarrent automatiquement entre 2 et 15 minutes après la validation de votre commande. Le délai estimé est affiché sur chaque service.",
  },
  {
    q: "Mon compte doit-il être public pour commander ?",
    a: "Oui, votre profil ou publication doit obligatoirement être en mode PUBLIC avant de passer commande. Aucun mot de passe de vos réseaux sociaux n'est jamais demandé.",
  },
  {
    q: "Que se passe-t-il si ma commande est annulée ou incomplète ?",
    a: "En cas de lien invalide, de compte privé ou d'annulation partielle, le système rembourse automatiquement le montant non livré directement sur votre portefeuille IziBooster.",
  },
  {
    q: "À quoi sert le badge « Garantie Refill » ?",
    a: "Si une légère baisse survient sur un service garanti Refill, vous pouvez cliquer sur « Refill » depuis votre tableau de bord pour relancer gratuitement la complétion.",
  },
  {
    q: "Quels moyens de paiement sont acceptés ?",
    a: "Vous pouvez recharger votre portefeuille en FCFA (XOF) ou USD via Mobile Money ou paiement en ligne sécurisé.",
  },
] as const;

export function FaqAccordion() {
  const [openIndex, setOpenIndex] = React.useState<number | null>(0);

  return (
    <section className="space-y-4">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-violet-600 dark:text-violet-400">
          QUESTIONS FRÉQUENTES
        </p>
        <h2 className="mt-1 flex items-center gap-2 text-2xl font-extrabold tracking-tight text-[#120d26] dark:text-white">
          <HelpCircle className="size-5 text-violet-600 dark:text-violet-400" />
          Tout savoir avant de commander
        </h2>
      </div>

      <div className="space-y-2.5">
        {FAQS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={item.q}
              className={`rounded-2xl border bg-white transition-all dark:bg-card ${
                isOpen
                  ? "border-violet-400 shadow-sm shadow-violet-500/10 dark:border-violet-500/70"
                  : "border-violet-200/80 hover:border-violet-300 dark:border-violet-800/50"
              }`}
            >
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left text-sm font-semibold text-[#120d26] dark:text-white"
                aria-expanded={isOpen}
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`size-4 shrink-0 text-violet-600 transition-transform duration-200 dark:text-violet-400 ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              {isOpen && (
                <div className="border-t border-violet-100 px-4 py-3 text-sm leading-relaxed text-[#5b5478] dark:border-white/10 dark:text-[#c7bfe3]">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
