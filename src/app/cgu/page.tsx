import type { Metadata } from "next";
import {
  LegalPageLayout,
  type LegalSection,
} from "@/components/legal/legal-page-layout";

export const metadata: Metadata = {
  title: "CGU & CGV — Conditions Générales",
  description:
    "Conditions Générales d'Utilisation et de Vente (CGU / CGV) d'IziBooster : fonctionnement du portefeuille, paiements Mobile Money, livraison et garanties.",
};

const SECTIONS: LegalSection[] = [
  {
    title: "Objet et champ d'application",
    paragraphs: [
      "Les présentes Conditions Générales d'Utilisation et de Vente (CGU / CGV) régissent l'ensemble des achats de prestations digitales et l'utilisation du portefeuille client sur IziBooster (https://www.izibooster.site).",
    ],
  },
  {
    title: "Processus de commande et validation en 4 étapes",
    paragraphs: [
      "Le tunnel de commande sur IziBooster est conçu pour être clair et sans surprise :",
    ],
    bullets: [
      "Étape 1 & 2 : choix du réseau social, du type de service et du niveau de qualité avec affichage du prix unitaire pour 1 000 unités.",
      "Étape 3 : choix de la quantité exacte, saisie du lien public et vérification du solde disponible.",
      "Recharge préalable : si le solde est insuffisant, le client peut recharger son portefeuille au montant souhaité via nos moyens de paiement en ligne sécurisés avant de passer à l'étape finale.",
      "Étape 4 : récapitulatif complet et confirmation définitive déclenchant le débit du portefeuille et l'envoi de la commande.",
    ],
  },
  {
    title: "Prix, devises et modalités de paiement",
    paragraphs: [
      "Les prix sont exprimés en FCFA (XOF) ou en Dollars US (USD) toutes taxes comprises applicables au service digital. Le paiement des recharges s'effectue de manière sécurisée via nos partenaires de paiement Mobile Money et cartes bancaires (FeexPay).",
      "Le solde crédité sur votre portefeuille IziBooster reste disponible sans date d'expiration pour l'ensemble de vos futures commandes.",
    ],
  },
  {
    title: "Conditions de livraison et cas particuliers",
    paragraphs: [
      "La livraison démarre généralement quelques minutes après la confirmation. Toutefois, certains cas rendent l'exécution impossible sans faute d'IziBooster :",
    ],
    bullets: [
      "Compte passé en mode privé pendant la livraison.",
      "Changement de nom d'utilisateur ou suppression de la publication en cours de traitement.",
      "Lien erroné ou incompatible avec le service sélectionné.",
    ],
  },
  {
    title: "Garantie Refill, annulations et remboursements",
    paragraphs: [
      "Les services portant la mention « Refill » bénéficient d'une option de rechargement en cas de baisse dans les conditions prévues par l'offre.",
      "Si une commande est annulée (Canceled) ou partiellement exécutée (Partial) par le système, la valeur correspondante aux unités non livrées est immédiatement et automatiquement remboursée sur votre solde portefeuille IziBooster.",
    ],
  },
  {
    title: "Service client et médiation",
    paragraphs: [
      "Notre support est joignable via le système de tickets intégré à votre tableau de bord, via la page /contact ou par courriel à roblonde@izibooster.site pour examiner toute commande sous 24 heures ouvrées.",
    ],
  },
];

export default function CguPage() {
  return (
    <LegalPageLayout
      activePath="/cgu"
      badgeLabel="CGU & CGV officielles"
      title="Conditions Générales d'Utilisation et de Vente (CGU)"
      subtitle="Cadre transparent des commandes, recharges Mobile Money, garanties de livraison et remboursements sur votre portefeuille."
      sections={SECTIONS}
    />
  );
}
