import type { Metadata } from "next";
import {
  LegalPageLayout,
  type LegalSection,
} from "@/components/legal/legal-page-layout";

export const metadata: Metadata = {
  title: "Politique de confidentialité",
  description:
    "Politique de confidentialité d'IziBooster : protection des données personnelles, authentification Google OAuth sécurisée et confidentialité des paiements.",
};

const SECTIONS: LegalSection[] = [
  {
    title: "Identité du responsable de traitement",
    paragraphs: [
      "La présente Politique de confidentialité explique comment la plateforme IziBooster (accessible à l'adresse https://www.izibooster.site) collecte, utilise, protège et conserve les informations personnelles de ses utilisateurs.",
      "Nous nous engageons à traiter vos données de manière transparente, proportionnée et strictement limitée au bon fonctionnement de nos services de marketing digital et de gestion de commandes.",
    ],
  },
  {
    title: "Données collectées et authentification Google (Google OAuth)",
    paragraphs: [
      "Lors de la création ou de l'utilisation d'un compte sur IziBooster, nous collectons uniquement les données strictement nécessaires :",
    ],
    bullets: [
      "Authentification par e-mail : votre adresse e-mail, votre nom d'affichage (optionnel) et un mot de passe chiffré (hashé) géré par Supabase Auth.",
      "Connexion avec Google (« Continuer avec Google ») : lorsque vous choisissez de vous connecter via Google OAuth 2.0, nous accédons uniquement aux informations de base autorisées par les scopes standards (openid, email, profile), soit votre adresse e-mail, votre nom complet et votre photo de profil Google.",
      "Données de commande : le lien public de votre profil ou publication (ex. lien TikTok, Instagram, Facebook, YouTube, Telegram ou WhatsApp), la quantité commandée et l'historique de vos transactions.",
      "Données de paiement : les transactions Mobile Money (Wave, Orange Money, MTN Money, Moov Money) et cartes bancaires sont traitées exclusivement par notre prestataire de paiement agréé (FeexPay). IziBooster ne collecte ni ne stocke jamais vos codes PIN Mobile Money ou numéros de carte bancaire.",
    ],
  },
  {
    title: "Conformité Google API Services User Data Policy (Limited Use)",
    paragraphs: [
      "L'utilisation et le transfert vers toute autre application des informations reçues via les API Google respectent strictement la Politique relative aux données utilisateur des services d'API Google (Google API Services User Data Policy), y compris les exigences d'utilisation limitée (Limited Use).",
      "Les données obtenues via Google OAuth servent exclusivement à vous authentifier sur IziBooster et à personnaliser votre tableau de bord client. Elles ne sont jamais vendues, louées, ni utilisées à des fins de ciblage publicitaire tiers.",
    ],
  },
  {
    title: "Aucune demande de mot de passe de vos réseaux sociaux",
    paragraphs: [
      "Pour votre sécurité absolue, IziBooster ne vous demandera jamais le mot de passe de vos comptes TikTok, Instagram, Facebook, YouTube, Telegram ou WhatsApp. Seule l'URL publique du contenu à promouvoir est requise pour exécuter votre commande.",
    ],
  },
  {
    title: "Sécurité, hébergement et chiffrement",
    paragraphs: [
      "Toutes les communications entre votre navigateur et IziBooster sont chiffrées de bout en bout via HTTPS/TLS. L'hébergement applicatif est assuré par Vercel et la base de données ainsi que l'authentification sont opérées sur Supabase avec politiques de contrôle d'accès par ligne (Row Level Security).",
    ],
  },
  {
    title: "Cookies et stockage local",
    paragraphs: [
      "IziBooster utilise uniquement des cookies techniques essentiels au maintien de votre session authentifiée et des préférences locales d'interface (devise FCFA/USD, langue). Aucun traceur publicitaire tiers invasif n'est installé.",
    ],
  },
  {
    title: "Durée de conservation et droits des utilisateurs",
    paragraphs: [
      "Vos données de compte sont conservées tant que votre compte reste actif. Conformément aux réglementations sur la protection des données personnelles, vous disposez d'un droit d'accès, de rectification, d'exportation et de suppression intégrale de votre compte et de vos données.",
      "Pour exercer ces droits ou demander la suppression immédiate de votre compte, écrivez-nous à support@izibooster.site : votre demande est traitée sous 48 heures ouvrées.",
    ],
  },
];

export default function PolitiqueConfidentialitePage() {
  return (
    <LegalPageLayout
      activePath="/politique-de-confidentialite"
      badgeLabel="Confidentialité & Protection des Données"
      title="Politique de confidentialité"
      subtitle="Comment IziBooster protège vos données personnelles, sécurise votre connexion Google et garantit la confidentialité de vos paiements."
      sections={SECTIONS}
    />
  );
}
