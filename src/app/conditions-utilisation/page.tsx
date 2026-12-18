import type { Metadata } from "next";
import {
  LegalPageLayout,
  type LegalSection,
} from "@/components/legal/legal-page-layout";

export const metadata: Metadata = {
  title: "Conditions d'utilisation",
  description:
    "Conditions d'utilisation officielles de la plateforme IziBooster (Terms of Service) applicables à l'accès au site et à l'utilisation du compte client.",
};

const SECTIONS: LegalSection[] = [
  {
    title: "Acceptation des conditions",
    paragraphs: [
      "En accédant au site https://www.izibooster.site, en créant un compte par e-mail ou via « Continuer avec Google », ou en passant une commande sur IziBooster, vous acceptez sans réserve les présentes Conditions d'utilisation.",
    ],
  },
  {
    title: "Description du service IziBooster",
    paragraphs: [
      "IziBooster est une plateforme automatisée de prestations de visibilité et de marketing sur les réseaux sociaux destinée aux créateurs de contenu, marques, commerçants et agences, notamment en Afrique de l'Ouest (Bénin, Côte d'Ivoire, Sénégal, Togo) et à l'international.",
      "Les tarifs sont affichés de façon transparente en Francs CFA (XOF) et en Dollars US (USD) avant chaque validation.",
    ],
  },
  {
    title: "Compte utilisateur et sécurité d'accès",
    paragraphs: [
      "Chaque utilisateur est responsable de la confidentialité de ses identifiants de connexion ou de l'accès à son compte Google associé.",
    ],
    bullets: [
      "Les informations fournies lors de l'inscription doivent être exactes.",
      "Aucun prélèvement automatique ou abonnement caché n'est effectué : vous payez uniquement les recharges que vous initiez volontairement.",
      "IziBooster se réserve le droit de suspendre tout compte impliqué dans une tentative de fraude de paiement, d'abus technique ou d'utilisation malveillante.",
    ],
  },
  {
    title: "Règles d'utilisation des commandes",
    paragraphs: [
      "Avant de commander, le client s'engage à vérifier que le profil ou la publication cible est bien en mode PUBLIC et que le lien saisi est exact et actif pendant toute la durée de livraison.",
      "L'utilisateur s'engage à ne soumettre aucun lien faisant la promotion d'activités illicites, de haine, d'escroquerie ou de violation manifeste des lois applicables.",
    ],
  },
  {
    title: "Disponibilité, délais et responsabilité",
    paragraphs: [
      "IziBooster met en œuvre ses meilleurs moyens pour assurer une disponibilité continue du service et une exécution rapide des commandes. Les délais affichés sur chaque option sont des moyennes indicatives pouvant varier selon la charge des réseaux tiers.",
      "En cas de commande annulée ou partiellement livrée, le montant correspondant à la part non livrée est automatiquement recrédité sur le solde de votre portefeuille IziBooster.",
    ],
  },
  {
    title: "Modifications et contact",
    paragraphs: [
      "IziBooster peut mettre à jour les présentes Conditions d'utilisation afin de refléter les évolutions légales ou techniques du service. Pour toute question, contactez le support via /contact ou à roblonde@izibooster.site.",
    ],
  },
];

export default function ConditionsUtilisationPage() {
  return (
    <LegalPageLayout
      activePath="/conditions-utilisation"
      badgeLabel="Conditions d'utilisation (ToS)"
      title="Conditions d'utilisation"
      subtitle="Règles d'accès à la plateforme IziBooster, utilisation du compte client et engagements réciproques."
      sections={SECTIONS}
    />
  );
}
