import type { Metadata } from "next";
import {
  LegalPageLayout,
  type LegalSection,
} from "@/components/legal/legal-page-layout";

export const metadata: Metadata = {
  title: "Mentions légales",
  description:
    "Mentions légales d'IziBooster : éditeur du service, hébergement sécurisé, propriété intellectuelle et contact officiel.",
};

const SECTIONS: LegalSection[] = [
  {
    title: "Éditeur de la plateforme",
    paragraphs: [
      "Le site https://www.izibooster.site est édité par l'équipe IziBooster, plateforme SaaS spécialisée dans les services de visibilité digitale et l'automatisation de campagnes sur les réseaux sociaux.",
      "Adresse de contact officielle : support@izibooster.site.",
    ],
  },
  {
    title: "Hébergement et infrastructure",
    paragraphs: [
      "L'interface web et les API sont hébergées sur Vercel Inc. (infrastructure cloud sécurisée avec chiffrement HTTPS/TLS). Les bases de données et l'authentification des utilisateurs sont gérées via Supabase Inc.",
    ],
  },
  {
    title: "Sécurité des paiements",
    paragraphs: [
      "Les opérations de recharge par Mobile Money (Wave, Orange Money, MTN Money, Moov Money) et cartes bancaires sont traitées via des passerelles externes sécurisées (FeexPay). Toutes les signatures de webhook et requêtes serveurs sont vérifiées cryptographiquement.",
    ],
  },
  {
    title: "Indépendance vis-à-vis des réseaux sociaux",
    paragraphs: [
      "IziBooster est un service indépendant et n'est affilié, sponsorisé ni approuvé par TikTok, Meta (Instagram, Facebook, WhatsApp), Google (YouTube) ou Telegram. Les marques et logos cités restent la propriété exclusive de leurs détenteurs respectifs.",
    ],
  },
];

export default function MentionsLegalesPage() {
  return (
    <LegalPageLayout
      activePath="/mentions-legales"
      badgeLabel="Informations Légales"
      title="Mentions légales"
      subtitle="Informations officielles concernant l'éditeur, l'hébergement sécurisé et l'infrastructure technique d'IziBooster."
      sections={SECTIONS}
    />
  );
}
