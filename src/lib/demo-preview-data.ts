import { FALLBACK_SERVICES } from "@/lib/catalog/fallback-services";
import type { Database } from "@/types/database";

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
type OrderWithService = Database["public"]["Tables"]["orders"]["Row"] & {
  services?: {
    name: string;
    platform: string;
    category: string;
    refill_available: boolean;
  } | null;
};
type TransactionRow = Database["public"]["Tables"]["transactions"]["Row"];
type TicketRow = Database["public"]["Tables"]["support_tickets"]["Row"];
type ServiceRow = Database["public"]["Tables"]["services"]["Row"];

export const DEMO_PROFILE: ProfileRow = {
  id: "00000000-0000-0000-0000-000000000101",
  email: "aminata.diallo@exemple.sn",
  full_name: "Aminata Diallo",
  role: "admin",
  balance_xof: 14500,
  balance_usd: 12.5,
  referral_code: "IZI77SN",
  referred_by: null,
  created_at: "2026-11-28T10:00:00.000Z",
  updated_at: "2026-12-02T18:30:00.000Z",
};

export const DEMO_ORDERS: OrderWithService[] = [
  {
    id: "ord-demo-0001-aaaa-bbbb",
    user_id: DEMO_PROFILE.id,
    service_id: "10000000-0000-0000-0000-000000000001",
    external_order_id: "894210",
    target_url: "https://www.tiktok.com/@izibooster.sn",
    quantity: 2000,
    amount_charged: 3600,
    currency: "XOF",
    status: "in_progress",
    start_count: 1420,
    remains: 480,
    refill_status: "none",
    created_at: "2026-12-02T20:15:00.000Z",
    updated_at: "2026-12-02T21:10:00.000Z",
    services: {
      name: "TikTok Followers Haute Qualité [Garantie 30J]",
      platform: "tiktok",
      category: "Followers",
      refill_available: true,
    },
  },
  {
    id: "ord-demo-0002-cccc-dddd",
    user_id: DEMO_PROFILE.id,
    service_id: "10000000-0000-0000-0000-000000000004",
    external_order_id: "894102",
    target_url: "https://www.instagram.com/boutique_dakar/",
    quantity: 1000,
    amount_charged: 1950,
    currency: "XOF",
    status: "completed",
    start_count: 850,
    remains: 0,
    refill_status: "none",
    created_at: "2026-12-01T14:20:00.000Z",
    updated_at: "2026-12-01T15:05:00.000Z",
    services: {
      name: "Instagram Followers Premium [Garantie 60J]",
      platform: "instagram",
      category: "Followers",
      refill_available: true,
    },
  },
  {
    id: "ord-demo-0003-eeee-ffff",
    user_id: DEMO_PROFILE.id,
    service_id: "10000000-0000-0000-0000-000000000002",
    external_order_id: "893980",
    target_url: "https://www.tiktok.com/@izibooster.sn/video/74410293",
    quantity: 10000,
    amount_charged: 1500,
    currency: "XOF",
    status: "completed",
    start_count: 310,
    remains: 0,
    refill_status: "none",
    created_at: "2026-11-30T09:40:00.000Z",
    updated_at: "2026-11-30T10:00:00.000Z",
    services: {
      name: "TikTok Vues Ultra Rapides [Instantané]",
      platform: "tiktok",
      category: "Views",
      refill_available: false,
    },
  },
];

export const DEMO_TRANSACTIONS: TransactionRow[] = [
  {
    id: "tx-demo-001",
    user_id: DEMO_PROFILE.id,
    type: "deposit",
    amount: 10000,
    currency: "XOF",
    payment_method: "wave",
    payment_gateway: "fedapay",
    gateway_reference: "IZB-DEMO-1001",
    status: "completed",
    metadata: {},
    created_at: "2026-12-02T19:50:00.000Z",
  },
  {
    id: "tx-demo-002",
    user_id: DEMO_PROFILE.id,
    type: "order_payment",
    amount: 3600,
    currency: "XOF",
    payment_method: null,
    payment_gateway: null,
    gateway_reference: null,
    status: "completed",
    metadata: {},
    created_at: "2026-12-02T20:15:00.000Z",
  },
  {
    id: "tx-demo-003",
    user_id: DEMO_PROFILE.id,
    type: "referral_commission",
    amount: 700,
    currency: "XOF",
    payment_method: null,
    payment_gateway: null,
    gateway_reference: null,
    status: "completed",
    metadata: {},
    created_at: "2026-12-01T16:12:00.000Z",
  },
];

export const DEMO_TICKETS: TicketRow[] = [
  {
    id: "tkt-demo-001",
    user_id: DEMO_PROFILE.id,
    order_ids: "ord-demo-0001",
    subject: "Vitesse de livraison TikTok",
    message: "Bonjour, la commande avance bien, merci pour le suivi rapide !",
    attachment_url: null,
    status: "answered",
    created_at: "2026-12-02T20:45:00.000Z",
  },
];

export const DEMO_ADMIN_PROVIDERS = [
  {
    id: "00000000-0000-0000-0000-000000000001",
    name: "IziBooster Primary SMM (Démo)",
    api_url: "https://justanotherpanel.com/api/v2",
    balance: 142.85,
    is_active: true,
  },
];

export const DEMO_ADMIN_SERVICES: ServiceRow[] = FALLBACK_SERVICES.map(
  (s, idx) => ({
    ...s,
    provider_id: "00000000-0000-0000-0000-000000000001",
    provider_service_id: String(101 + idx),
    cost_rate: Math.round((s.sale_rate_usd / 2.5) * 100) / 100,
  })
);

export const DEMO_ADMIN_USERS = [
  {
    id: DEMO_PROFILE.id,
    email: DEMO_PROFILE.email,
    full_name: DEMO_PROFILE.full_name,
    role: "admin" as const,
    balance_xof: 14500,
    balance_usd: 12.5,
    created_at: "2026-11-28T10:00:00.000Z",
  },
  {
    id: "00000000-0000-0000-0000-000000000102",
    email: "kouadio.marc@exemple.ci",
    full_name: "Marc Kouadio",
    role: "reseller" as const,
    balance_xof: 48200,
    balance_usd: 0,
    created_at: "2026-11-29T12:30:00.000Z",
  },
  {
    id: "00000000-0000-0000-0000-000000000103",
    email: "fatou.sarr@exemple.sn",
    full_name: "Fatou Sarr",
    role: "customer" as const,
    balance_xof: 5000,
    balance_usd: 0,
    created_at: "2026-12-01T08:15:00.000Z",
  },
];

export const DEMO_PAYMENT_METHODS: Array<{
  id: string;
  code: string;
  label: string;
  gateway: "feexpay" | "fedapay" | "cinetpay" | "manual";
  gateway_label: string;
  api_url: string | null;
  merchant_id_preview: string | null;
  requires_phone: boolean;
  instructions: string | null;
  is_active: boolean;
  sort_order: number;
  has_credentials: boolean;
}> = [
  {
    id: "pm-demo-1",
    code: "mobile_money",
    label: "Mobile Money",
    gateway: "feexpay",
    gateway_label: "FeexPay",
    api_url: "https://api-v2.feexpay.me",
    merchant_id_preview: null,
    requires_phone: true,
    instructions: null,
    is_active: true,
    sort_order: 1,
    has_credentials: false,
  },
  {
    id: "pm-demo-2",
    code: "card",
    label: "Visa / Mastercard",
    gateway: "feexpay",
    gateway_label: "FeexPay",
    api_url: "https://api-v2.feexpay.me",
    merchant_id_preview: null,
    requires_phone: false,
    instructions: null,
    is_active: true,
    sort_order: 2,
    has_credentials: false,
  },
];

export const DEMO_ANNOUNCEMENTS: Database["public"]["Tables"]["announcements"]["Row"][] =
  [
    {
      id: "ann-demo-1",
      title: "Mise à jour Mobile Money",
      message:
        "Les paiements Mobile Money sont 100% opérationnels. Merci pour votre confiance.",
      severity: "info",
      is_active: true,
      created_by: DEMO_PROFILE.id,
      created_at: "2026-12-15T10:00:00.000Z",
    },
  ];

export const DEMO_VISITOR_COUNTRIES = [
  { countryCode: "BJ", visits: 142 },
  { countryCode: "CI", visits: 87 },
  { countryCode: "SN", visits: 64 },
  { countryCode: "TG", visits: 31 },
  { countryCode: "FR", visits: 18 },
];

export const DEMO_ADMIN_EMAILS: Database["public"]["Tables"]["admin_emails"]["Row"][] =
  [
    {
      id: "email-demo-1",
      recipient_user_id: DEMO_PROFILE.id,
      recipient_email: "client@izibooster.site",
      recipient_name: "Client Démo",
      sender_email: "IziBooster <roblonde@izibooster.site>",
      subject: "Bienvenue sur IziBooster",
      message:
        "Bonjour Client Démo,\nVotre compte est bien actif. N'hésitez pas à nous contacter si besoin.",
      provider: "smtp",
      status: "sent",
      error_message: null,
      sent_by: DEMO_PROFILE.id,
      created_at: "2026-12-18T16:30:00.000Z",
    },
  ];
