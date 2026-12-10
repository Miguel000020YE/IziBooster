import type { Database, SmmPlatform } from "@/types/database";

export type PublicService = Omit<
  Database["public"]["Tables"]["services"]["Row"],
  "cost_rate" | "provider_id" | "provider_service_id"
>;

export const FALLBACK_SERVICES: PublicService[] = [
  {
    id: "10000000-0000-0000-0000-000000000001",
    platform: "tiktok",
    category: "Followers",
    name: "TikTok Followers Haute Qualité [Garantie 30J]",
    description:
      "Abonnés TikTok profils actifs avec réapprovisionnement automatique 30 jours.",
    sale_rate_xof: 1800,
    sale_rate_usd: 3.0,
    min_quantity: 50,
    max_quantity: 100000,
    refill_available: true,
    average_speed: "15-30 min",
    link_regex: "^https?:\\/\\/(www\\.|vm\\.)?tiktok\\.com\\/@?[A-Za-z0-9._-]+",
    is_active: true,
    created_at: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "10000000-0000-0000-0000-000000000002",
    platform: "tiktok",
    category: "Views",
    name: "TikTok Vues Ultra Rapides [Instantané]",
    description:
      "Vues organiques rapides pour propulser vos vidéos dans Pour Toi.",
    sale_rate_xof: 150,
    sale_rate_usd: 0.25,
    min_quantity: 500,
    max_quantity: 1000000,
    refill_available: false,
    average_speed: "2-5 min",
    link_regex: "^https?:\\/\\/(www\\.|vm\\.|vt\\.)?tiktok\\.com\\/.+",
    is_active: true,
    created_at: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "10000000-0000-0000-0000-000000000003",
    platform: "tiktok",
    category: "Likes",
    name: "TikTok Likes Vidéo Réels",
    description:
      "Mentions J'aime stables et naturelles sur vos publications TikTok.",
    sale_rate_xof: 600,
    sale_rate_usd: 1.0,
    min_quantity: 50,
    max_quantity: 100000,
    refill_available: true,
    average_speed: "5-15 min",
    link_regex: "^https?:\\/\\/(www\\.|vm\\.|vt\\.)?tiktok\\.com\\/.+",
    is_active: true,
    created_at: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "10000000-0000-0000-0000-000000000004",
    platform: "instagram",
    category: "Followers",
    name: "Instagram Followers Premium [Garantie 60J]",
    description:
      "Abonnés Instagram haute rétention avec garantie Refill 60 jours.",
    sale_rate_xof: 1950,
    sale_rate_usd: 3.25,
    min_quantity: 50,
    max_quantity: 100000,
    refill_available: true,
    average_speed: "10-25 min",
    link_regex: "^https?:\\/\\/(www\\.)?instagram\\.com\\/[A-Za-z0-9._]+\\/?",
    is_active: true,
    created_at: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "10000000-0000-0000-0000-000000000005",
    platform: "instagram",
    category: "Likes",
    name: "Instagram Likes Reels & Posts",
    description:
      "Likes instantanés pour améliorer la portée de vos Reels et publications.",
    sale_rate_xof: 450,
    sale_rate_usd: 0.75,
    min_quantity: 50,
    max_quantity: 50000,
    refill_available: false,
    average_speed: "2-10 min",
    link_regex:
      "^https?:\\/\\/(www\\.)?instagram\\.com\\/(p|reel|tv)\\/[A-Za-z0-9_-]+",
    is_active: true,
    created_at: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "10000000-0000-0000-0000-000000000006",
    platform: "facebook",
    category: "Followers",
    name: "Facebook Abonnés Page & Profil",
    description:
      "Augmentez la crédibilité de votre page Facebook business en Afrique de l'Ouest.",
    sale_rate_xof: 1600,
    sale_rate_usd: 2.7,
    min_quantity: 100,
    max_quantity: 100000,
    refill_available: true,
    average_speed: "30-60 min",
    link_regex: "^https?:\\/\\/(www\\.|m\\.|web\\.)?facebook\\.com\\/.+",
    is_active: true,
    created_at: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "10000000-0000-0000-0000-000000000007",
    platform: "youtube",
    category: "Views",
    name: "YouTube Vues Haute Rétention",
    description:
      "Vues YouTube stables pour monétisation et référencement vidéo.",
    sale_rate_xof: 2200,
    sale_rate_usd: 3.6,
    min_quantity: 100,
    max_quantity: 200000,
    refill_available: true,
    average_speed: "1-3 heures",
    link_regex:
      "^https?:\\/\\/(www\\.|m\\.)?(youtube\\.com\\/(watch\\?v=|shorts\\/)|youtu\\.be\\/)[A-Za-z0-9_-]+",
    is_active: true,
    created_at: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "10000000-0000-0000-0000-000000000008",
    platform: "telegram",
    category: "Members",
    name: "Telegram Membres Canal & Groupe",
    description:
      "Membres fiables pour vos canaux Telegram communautaires et crypto/business.",
    sale_rate_xof: 1750,
    sale_rate_usd: 2.9,
    min_quantity: 50,
    max_quantity: 50000,
    refill_available: true,
    average_speed: "10-20 min",
    link_regex: "^https?:\\/\\/(t\\.me|telegram\\.me)\\/[A-Za-z0-9_+]+",
    is_active: true,
    created_at: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "10000000-0000-0000-0000-000000000009",
    platform: "whatsapp",
    category: "Followers",
    name: "WhatsApp Abonnés Chaîne",
    description:
      "Abonnés pour développer rapidement votre chaîne WhatsApp professionnelle.",
    sale_rate_xof: 3200,
    sale_rate_usd: 5.3,
    min_quantity: 50,
    max_quantity: 50000,
    refill_available: true,
    average_speed: "30-90 min",
    link_regex: "^https?:\\/\\/whatsapp\\.com\\/channel\\/[A-Za-z0-9_-]+",
    is_active: true,
    created_at: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "10000000-0000-0000-0000-000000000010",
    platform: "x",
    category: "Followers",
    name: "X (Twitter) Followers Profil",
    description: "Abonnés X pour renforcer l'autorité de votre compte.",
    sale_rate_xof: 2500,
    sale_rate_usd: 4.1,
    min_quantity: 50,
    max_quantity: 50000,
    refill_available: true,
    average_speed: "20-45 min",
    link_regex: "^https?:\\/\\/(www\\.)?(x\\.com|twitter\\.com)\\/[A-Za-z0-9_]+",
    is_active: true,
    created_at: "2026-01-01T00:00:00.000Z",
  },
];

export interface SeoServicePageDef {
  platform: SmmPlatform;
  slug: string;
  serviceId: string;
  h1: string;
  metaTitle: string;
  metaDescription: string;
  intro: string;
  faqs: Array<{ question: string; answer: string }>;
}

export const SEO_SERVICE_PAGES: SeoServicePageDef[] = [
  {
    platform: "tiktok",
    slug: "acheter-followers-tiktok",
    serviceId: "10000000-0000-0000-0000-000000000001",
    h1: "Acheter des Followers TikTok en Afrique de l'Ouest (Wave & Orange Money)",
    metaTitle: "Acheter Followers TikTok pas cher en FCFA | Wave & Orange Money",
    metaDescription:
      "Boostez votre compte TikTok dès maintenant avec des abonnés haute qualité garantis 30 jours. Paiement instantané par Wave, Orange Money, MTN MoMo et Moov.",
    intro:
      "Développez votre crédibilité sur TikTok au Sénégal, en Côte d'Ivoire, au Bénin et au Togo grâce à une livraison progressive, sécurisée et sans mot de passe.",
    faqs: [
      {
        question: "Faut-il donner mon mot de passe TikTok ?",
        answer:
          "Jamais. Seul le lien public de votre profil ou vidéo TikTok est nécessaire pour lancer la livraison.",
      },
      {
        question: "Quels moyens de paiement sont acceptés en FCFA ?",
        answer:
          "Vous pouvez recharger votre portefeuille IziBooster via Wave, Orange Money, MTN MoMo, Moov Money ou carte bancaire.",
      },
      {
        question: "Que se passe-t-il en cas de baisse d'abonnés ?",
        answer:
          "Nos services marqués Garantie 30J incluent un bouton Recharger (Refill) en un clic depuis votre tableau de bord.",
      },
    ],
  },
  {
    platform: "tiktok",
    slug: "acheter-vues-tiktok",
    serviceId: "10000000-0000-0000-0000-000000000002",
    h1: "Acheter des Vues TikTok Ultra Rapides en FCFA",
    metaTitle: "Acheter Vues TikTok Instantanées en FCFA",
    metaDescription:
      "Propulsez vos vidéos TikTok dans l'algorithme Pour Toi à partir de 150 FCFA les 1 000 vues. Livraison en quelques minutes.",
    intro:
      "Idéal pour déclencher la viralité de vos vidéos TikTok dès la publication et renforcer la preuve sociale.",
    faqs: [
      {
        question: "En combien de temps arrivent les vues TikTok ?",
        answer:
          "Le démarrage s'effectue généralement entre 2 et 5 minutes après la validation de votre commande.",
      },
      {
        question: "Puis-je commander pour plusieurs vidéos ?",
        answer:
          "Oui, votre solde Wallet vous permet de lancer autant de commandes que nécessaire en un clic.",
      },
    ],
  },
  {
    platform: "tiktok",
    slug: "acheter-likes-tiktok",
    serviceId: "10000000-0000-0000-0000-000000000003",
    h1: "Acheter des Likes TikTok Réels en FCFA",
    metaTitle: "Acheter Likes TikTok Rapides en FCFA",
    metaDescription:
      "Boostez l'engagement de vos vidéos TikTok avec des likes stables et naturels. Paiement Wave, Orange Money et MTN MoMo.",
    intro:
      "Augmentez le taux d'engagement de vos publications TikTok pour maximiser vos chances d'apparaître dans les tendances.",
    faqs: [
      {
        question: "Les likes TikTok sont-ils garantis ?",
        answer:
          "Oui, ce service inclut la garantie Refill en cas de baisse.",
      },
    ],
  },
  {
    platform: "instagram",
    slug: "acheter-followers-instagram",
    serviceId: "10000000-0000-0000-0000-000000000004",
    h1: "Acheter des Followers Instagram Garantis 60 Jours",
    metaTitle: "Acheter Followers Instagram en FCFA (Wave, Orange Money)",
    metaDescription:
      "Augmentez vos abonnés Instagram pour votre boutique ou marque personnelle. Livraison rapide, garantie Refill 60 jours et paiement Mobile Money.",
    intro:
      "Renforcez la confiance de vos clients sur Instagram avec des profils stables adaptés aux créateurs et e-commerçants.",
    faqs: [
      {
        question: "Mon compte Instagram doit-il être public ?",
        answer:
          "Oui, votre profil doit être en mode public pendant toute la durée de la livraison.",
      },
      {
        question: "Comment payer par Wave ou Orange Money ?",
        answer:
          "Rechargez votre portefeuille IziBooster en FCFA puis validez votre commande instantanément.",
      },
    ],
  },
  {
    platform: "instagram",
    slug: "acheter-likes-instagram",
    serviceId: "10000000-0000-0000-0000-000000000005",
    h1: "Acheter des Likes Instagram Reels & Posts en FCFA",
    metaTitle: "Acheter Likes Instagram Instantanés en FCFA",
    metaDescription:
      "Donnez plus de visibilité à vos Reels et publications Instagram à partir de 450 FCFA les 1 000 likes.",
    intro:
      "Idéal pour booster la portée de vos Reels produits et campagnes Instagram en Afrique de l'Ouest.",
    faqs: [
      {
        question: "Puis-je choisir une photo ou un Reel ?",
        answer:
          "Oui, collez le lien direct du post (/p/...) ou du Reel (/reel/...) lors de la commande.",
      },
    ],
  },
  {
    platform: "facebook",
    slug: "acheter-abonnes-page-facebook",
    serviceId: "10000000-0000-0000-0000-000000000006",
    h1: "Acheter des Abonnés Page Facebook en Afrique de l'Ouest",
    metaTitle: "Acheter Abonnés Page Facebook en FCFA",
    metaDescription:
      "Développez votre page Facebook business avec des abonnés rapides payables par Mobile Money (Wave, Orange Money, MTN, Moov).",
    intro:
      "Indispensable pour rassurer vos acheteurs sur Facebook Marketplace et vos campagnes publicitaires locales.",
    faqs: [
      {
        question: "Est-ce compatible avec les pages Facebook professionnelles ?",
        answer:
          "Oui, collez simplement le lien public de votre page Facebook lors de la commande.",
      },
    ],
  },
  {
    platform: "youtube",
    slug: "acheter-vues-youtube",
    serviceId: "10000000-0000-0000-0000-000000000007",
    h1: "Acheter des Vues YouTube Haute Rétention en FCFA",
    metaTitle: "Acheter Vues YouTube Haute Rétention en FCFA",
    metaDescription:
      "Boostez le référencement et la crédibilité de vos vidéos et Shorts YouTube avec nos vues haute rétention payables en FCFA.",
    intro:
      "Améliorez le classement de vos vidéos et attirez plus de clics organiques grâce à une rétention optimisée.",
    faqs: [
      {
        question: "Les YouTube Shorts sont-ils compatibles ?",
        answer:
          "Oui, nos services acceptent aussi bien les liens youtube.com/watch que les liens Shorts et youtu.be.",
      },
    ],
  },
  {
    platform: "telegram",
    slug: "acheter-membres-telegram",
    serviceId: "10000000-0000-0000-0000-000000000008",
    h1: "Acheter des Membres pour Canal & Groupe Telegram",
    metaTitle: "Acheter Membres Telegram en FCFA (Wave & Orange Money)",
    metaDescription:
      "Faites grandir votre communauté Telegram rapidement avec une livraison fiable et un paiement Mobile Money en FCFA.",
    intro:
      "Idéal pour les canaux d'information, communautés crypto, pronostics ou e-commerce sur Telegram.",
    faqs: [
      {
        question: "Quel lien fournir pour Telegram ?",
        answer:
          "Fournissez le lien public t.me/nomducanal de votre canal ou groupe public.",
      },
    ],
  },
  {
    platform: "whatsapp",
    slug: "acheter-abonnes-chaine-whatsapp",
    serviceId: "10000000-0000-0000-0000-000000000009",
    h1: "Acheter des Abonnés pour Chaîne WhatsApp en FCFA",
    metaTitle: "Acheter Abonnés Chaîne WhatsApp en FCFA",
    metaDescription:
      "Développez l'audience de votre chaîne WhatsApp professionnelle en Afrique de l'Ouest grâce au paiement Mobile Money.",
    intro:
      "Donnez immédiatement de la visibilité à votre chaîne WhatsApp auprès de votre audience francophone.",
    faqs: [
      {
        question: "Où trouver le lien de ma chaîne WhatsApp ?",
        answer:
          "Ouvrez votre chaîne WhatsApp, cliquez sur Partager le lien de la chaîne (whatsapp.com/channel/...) et collez-le dans IziBooster.",
      },
    ],
  },
  {
    platform: "x",
    slug: "acheter-followers-x-twitter",
    serviceId: "10000000-0000-0000-0000-000000000010",
    h1: "Acheter des Followers X (Twitter) en FCFA",
    metaTitle: "Acheter Followers X (Twitter) en FCFA",
    metaDescription:
      "Renforcez votre autorité sur X (Twitter) avec des abonnés rapides et garantis, payables par Wave, Orange Money et MTN MoMo.",
    intro:
      "Accélérez la croissance de votre profil X pour vos marques, créateurs et projets Web3.",
    faqs: [
      {
        question: "La livraison est-elle automatique ?",
        answer:
          "Oui, votre commande est transmise automatiquement dès sa validation.",
      },
    ],
  },
];
