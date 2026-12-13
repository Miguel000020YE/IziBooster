import type { Metadata } from "next";
import {
  LegalPageLayout,
  type LegalSection,
} from "@/components/legal/legal-page-layout";

export const metadata: Metadata = {
  title: "Politique de remboursement & Sécurité",
  description:
    "Garanties de remboursement automatique sur solde, protection des paiements Mobile Money et assistance client IziBooster.",
};

const SECTIONS: LegalSection[] = [
  {
    title: "Remboursement automatique sur votre solde",
    paragraphs: [
      "Sur IziBooster, vous ne perdez jamais votre argent lorsqu'une prestation ne peut pas être complétée.",
    ],
    bullets: [
      "Commande annulée (Canceled) : 100 % du montant débité est automatiquement recrédité sur votre solde IziBooster.",
      "Commande partielle (Partial) : le montant exact correspondant aux unités restantes non livrées est automatiquement recrédité sur votre solde.",
    ],
  },
  {
    title: "Recharges de portefeuille et litiges de paiement",
    paragraphs: [
      "Si un paiement Mobile Money ou par carte bancaire a été débité mais n'apparaît pas encore dans votre portefeuille après 5 minutes, contactez immédiatement support@izibooster.site avec votre référence de transaction afin que notre équipe vérifie et crédite votre solde après contrôle auprès de FeexPay.",
      "Les dépôts crédités et disponibles sur le portefeuille sont utilisables librement sur tout le catalogue IziBooster.",
    ],
  },
  {
    title: "Garantie de recomplétion (Refill)",
    paragraphs: [
      "Les services identifiés par le badge « Refill » permettent de déclencher un bouton de recomplétion directement depuis votre tableau de bord (/dashboard) si une baisse survient pendant la période couverte.",
    ],
  },
  {
    title: "Sécurité anti-fraude et zéro abonnement caché",
    paragraphs: [
      "IziBooster fonctionne uniquement par prépaiement à la demande : aucun prélèvement récurrent ni abonnement automatique n'est jamais appliqué à votre compte Mobile Money ou à votre carte bancaire.",
    ],
  },
];

export default function PolitiqueRemboursementPage() {
  return (
    <LegalPageLayout
      activePath="/politique-remboursement"
      badgeLabel="Garantie & Protection Client"
      title="Politique de remboursement et sécurité des paiements"
      subtitle="Transparence totale sur les remboursements automatiques de commandes annulées ou partielles et sur la sécurité de vos transactions."
      sections={SECTIONS}
    />
  );
}
