"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  CreditCard,
  Download,
  ExternalLink,
  Eye,
  Globe,
  HelpCircle,
  History,
  Loader2,
  Mail,
  Megaphone,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  ShoppingBag,
  Trash2,
  Users,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatMoney, formatRelativeDate } from "@/lib/format";
import {
  countryCodeToFlagEmoji,
  getCountryDisplayName,
} from "@/lib/geo/country";
import type {
  AnnouncementSeverity,
  Database,
  PaymentGatewayKind,
  TicketStatus,
  UserRole,
} from "@/types/database";

type ProviderItem = Pick<
  Database["public"]["Tables"]["smm_providers"]["Row"],
  "id" | "name" | "api_url" | "balance" | "is_active"
>;

type ServiceItem = Database["public"]["Tables"]["services"]["Row"];
type OrderItem = Pick<
  Database["public"]["Tables"]["orders"]["Row"],
  | "id"
  | "status"
  | "amount_charged"
  | "currency"
  | "quantity"
  | "external_order_id"
  | "created_at"
>;
type TicketItem = Database["public"]["Tables"]["support_tickets"]["Row"];
type UserItem = Pick<
  Database["public"]["Tables"]["profiles"]["Row"],
  "id" | "email" | "full_name" | "role" | "balance_xof" | "balance_usd" | "created_at"
>;

export interface VisitorCountryStat {
  countryCode: string;
  visits: number;
}

export interface AdminPaymentMethodItem {
  id: string;
  code: string;
  label: string;
  gateway: PaymentGatewayKind;
  gateway_label: string;
  api_url: string | null;
  merchant_id_preview: string | null;
  requires_phone: boolean;
  instructions: string | null;
  is_active: boolean;
  sort_order: number;
  has_credentials: boolean;
}

type AnnouncementItem = Database["public"]["Tables"]["announcements"]["Row"];
type AdminEmailItem = Database["public"]["Tables"]["admin_emails"]["Row"];
type GatewayChoice = "feexpay" | "fedapay" | "cinetpay" | "custom";

const GATEWAY_DEFAULT_API_URL: Record<GatewayChoice, string> = {
  feexpay: "https://api-v2.feexpay.me",
  fedapay: "https://api.fedapay.com/v1",
  cinetpay: "https://api-checkout.cinetpay.com/v2/payment",
  custom: "https://api.passerelle.com/v1/checkout",
};

interface AdminPanelClientProps {
  stats: {
    usersCount: number;
    totalVisits: number;
    ordersCount: number;
    revenueXof: number;
    revenueUsd: number;
    openTicketsCount: number;
  };
  visitorCountries: VisitorCountryStat[];
  paymentMethods: AdminPaymentMethodItem[];
  announcements: AnnouncementItem[];
  providers: ProviderItem[];
  services: ServiceItem[];
  orders: OrderItem[];
  tickets: TicketItem[];
  emailConfigured?: boolean;
  senderEmail?: string;
  sentEmailsCount?: number;
}

export function AdminPanelClient({
  stats,
  visitorCountries,
  paymentMethods,
  announcements,
  providers,
  services,
  orders,
  tickets,
  emailConfigured = false,
  senderEmail = "IziBooster <roblonde@izibooster.site>",
  sentEmailsCount = 0,
}: AdminPanelClientProps) {
  const router = useRouter();

  // État Ajout Passerelle / Moyen de paiement (dépôt instantané automatique)
  const [pmLabel, setPmLabel] = React.useState("");
  const [pmCode, setPmCode] = React.useState("");
  const [pmGateway, setPmGateway] = React.useState<GatewayChoice>("feexpay");
  const [pmApiUrl, setPmApiUrl] = React.useState("");
  const [pmMerchantId, setPmMerchantId] = React.useState("");
  const [pmSecretKey, setPmSecretKey] = React.useState("");
  const [pmRequiresPhone, setPmRequiresPhone] = React.useState(true);
  const [pmSaving, setPmSaving] = React.useState(false);
  const [pmFeedback, setPmFeedback] = React.useState<string | null>(null);
  const [pmBusyId, setPmBusyId] = React.useState<string | null>(null);

  // État Liste utilisateurs (modale « Voir les utilisateurs »)
  const [usersModalOpen, setUsersModalOpen] = React.useState(false);
  const [usersList, setUsersList] = React.useState<UserItem[]>([]);
  const [usersTotal, setUsersTotal] = React.useState(stats.usersCount);
  const [usersQuery, setUsersQuery] = React.useState("");
  const [usersPage, setUsersPage] = React.useState(1);
  const [usersTotalPages, setUsersTotalPages] = React.useState(1);
  const [usersLoading, setUsersLoading] = React.useState(false);
  const [usersError, setUsersError] = React.useState<string | null>(null);

  // État Modale Contacter un utilisateur par e-mail
  const [contactUser, setContactUser] = React.useState<UserItem | null>(null);
  const [contactSubject, setContactSubject] = React.useState("");
  const [contactMessage, setContactMessage] = React.useState("");
  const [contactSending, setContactSending] = React.useState(false);
  const [contactError, setContactError] = React.useState<string | null>(null);
  const [contactSuccess, setContactSuccess] = React.useState<string | null>(
    null
  );
  const [contactNotConfigured, setContactNotConfigured] =
    React.useState(false);

  // État Historique des e-mails envoyés (modale « E-mails envoyés »)
  const [emailsModalOpen, setEmailsModalOpen] = React.useState(false);
  const [emailsList, setEmailsList] = React.useState<AdminEmailItem[]>([]);
  const [emailsTotal, setEmailsTotal] = React.useState(sentEmailsCount);
  const [emailsQuery, setEmailsQuery] = React.useState("");
  const [emailsPage, setEmailsPage] = React.useState(1);
  const [emailsTotalPages, setEmailsTotalPages] = React.useState(1);
  const [emailsLoading, setEmailsLoading] = React.useState(false);
  const [emailsError, setEmailsError] = React.useState<string | null>(null);
  const [emailsTableMissing, setEmailsTableMissing] = React.useState(false);

  // État Pays d'origine des visiteurs (modale « Voir les pays »)
  const [countriesModalOpen, setCountriesModalOpen] = React.useState(false);
  const [countryQuery, setCountryQuery] = React.useState("");

  const filteredCountries = React.useMemo(() => {
    const q = countryQuery.trim().toLowerCase();
    if (!q) return visitorCountries;
    return visitorCountries.filter((item) => {
      const label =
        item.countryCode === "XX"
          ? "Origine inconnue"
          : getCountryDisplayName(item.countryCode, "fr");
      return (
        label.toLowerCase().includes(q) ||
        item.countryCode.toLowerCase().includes(q)
      );
    });
  }, [visitorCountries, countryQuery]);

  // État Annonces clients
  const [annTitle, setAnnTitle] = React.useState("");
  const [annMessage, setAnnMessage] = React.useState("");
  const [annSeverity, setAnnSeverity] =
    React.useState<AnnouncementSeverity>("info");
  const [annSaving, setAnnSaving] = React.useState(false);
  const [annFeedback, setAnnFeedback] = React.useState<string | null>(null);
  const [annBusyId, setAnnBusyId] = React.useState<string | null>(null);

  const [providerName, setProviderName] = React.useState("");
  const [providerUrl, setProviderUrl] = React.useState("");
  const [providerKey, setProviderKey] = React.useState("");
  const [providerSaving, setProviderSaving] = React.useState(false);
  const [providerFeedback, setProviderFeedback] = React.useState<string | null>(
    null
  );
  const [syncingProviderId, setSyncingProviderId] = React.useState<string | null>(
    null
  );
  const [providerSyncMsg, setProviderSyncMsg] = React.useState<string | null>(
    null
  );

  const [rateEdits, setRateEdits] = React.useState<
    Record<string, { xof: string; usd: string }>
  >({});
  const [savingServiceId, setSavingServiceId] = React.useState<string | null>(
    null
  );
  const [updatingTicketId, setUpdatingTicketId] = React.useState<string | null>(
    null
  );
  const [updatingUserId, setUpdatingUserId] = React.useState<string | null>(
    null
  );

  async function handleSaveProvider(e: React.FormEvent) {
    e.preventDefault();
    setProviderSaving(true);
    setProviderFeedback(null);

    try {
      const res = await fetch("/api/admin/providers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: providerName,
          apiUrl: providerUrl,
          apiKey: providerKey,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setProviderFeedback(data.error || "Erreur d'enregistrement.");
        return;
      }
      setProviderName("");
      setProviderUrl("");
      setProviderKey("");
      setProviderFeedback("Fournisseur ajouté et solde vérifié.");
      router.refresh();
    } finally {
      setProviderSaving(false);
    }
  }

  async function handleSyncProvider(providerId: string, importServices: boolean) {
    setSyncingProviderId(providerId);
    setProviderSyncMsg(null);
    try {
      const res = await fetch(`/api/admin/providers/${providerId}/sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          importServices,
          marginMultiplier: 2.5,
          usdToXof: 620,
        }),
      });
      const data = (await res.json()) as {
        balance?: number;
        imported?: number;
        error?: string;
      };
      if (!res.ok) {
        setProviderSyncMsg(data.error || "Échec synchronisation fournisseur.");
        return;
      }
      setProviderSyncMsg(
        importServices
          ? `Solde : $${Number(data.balance ?? 0).toFixed(2)} • ${data.imported ?? 0} service(s) importé(s).`
          : `Solde fournisseur actualisé : $${Number(data.balance ?? 0).toFixed(2)}.`
      );
      router.refresh();
    } finally {
      setSyncingProviderId(null);
    }
  }

  async function handleUpdateService(svc: ServiceItem, toggleActive?: boolean) {
    setSavingServiceId(svc.id);
    const edit = rateEdits[svc.id];
    const saleRateXof = edit?.xof
      ? Number(edit.xof)
      : Number(svc.sale_rate_xof);
    const saleRateUsd = edit?.usd
      ? Number(edit.usd)
      : Number(svc.sale_rate_usd);

    try {
      const res = await fetch(`/api/admin/services/${svc.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          saleRateXof,
          saleRateUsd,
          isActive: toggleActive ? !svc.is_active : svc.is_active,
        }),
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setSavingServiceId(null);
    }
  }

  async function handleTicketStatus(ticketId: string, status: TicketStatus) {
    setUpdatingTicketId(ticketId);
    try {
      const res = await fetch(`/api/admin/tickets/${ticketId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setUpdatingTicketId(null);
    }
  }

  const loadUsers = React.useCallback(async (q: string, pageNum: number) => {
    setUsersLoading(true);
    setUsersError(null);
    try {
      const params = new URLSearchParams({
        page: String(pageNum),
        limit: "25",
      });
      if (q.trim()) params.set("q", q.trim());

      const res = await fetch(`/api/admin/users?${params.toString()}`, {
        cache: "no-store",
      });
      const data = (await res.json()) as {
        users?: UserItem[];
        total?: number;
        page?: number;
        totalPages?: number;
        error?: string;
      };
      if (!res.ok) {
        setUsersError(data.error || "Impossible de charger les utilisateurs.");
        return;
      }
      setUsersList(data.users ?? []);
      setUsersTotal(data.total ?? 0);
      setUsersPage(data.page ?? 1);
      setUsersTotalPages(data.totalPages ?? 1);
    } catch {
      setUsersError("Erreur réseau.");
    } finally {
      setUsersLoading(false);
    }
  }, []);

  function handleOpenUsersModal() {
    setUsersModalOpen(true);
    void loadUsers(usersQuery, 1);
  }

  const loadSentEmails = React.useCallback(async (q: string, pageNum: number) => {
    setEmailsLoading(true);
    setEmailsError(null);
    try {
      const params = new URLSearchParams({
        page: String(pageNum),
        limit: "20",
      });
      if (q.trim()) params.set("q", q.trim());

      const res = await fetch(`/api/admin/emails?${params.toString()}`, {
        cache: "no-store",
      });
      const data = (await res.json()) as {
        emails?: AdminEmailItem[];
        total?: number;
        page?: number;
        totalPages?: number;
        tableMissing?: boolean;
        error?: string;
      };
      if (!res.ok) {
        setEmailsError(
          data.error || "Impossible de charger l'historique des e-mails."
        );
        return;
      }
      setEmailsList(data.emails ?? []);
      setEmailsTotal(data.total ?? 0);
      setEmailsPage(data.page ?? 1);
      setEmailsTotalPages(data.totalPages ?? 1);
      setEmailsTableMissing(Boolean(data.tableMissing));
    } catch {
      setEmailsError("Erreur réseau.");
    } finally {
      setEmailsLoading(false);
    }
  }, []);

  function handleOpenEmailsHistoryModal() {
    setContactUser(null);
    setUsersModalOpen(false);
    setEmailsModalOpen(true);
    void loadSentEmails(emailsQuery, 1);
  }

  function handleOpenContactUser(user: UserItem) {
    setEmailsModalOpen(false);
    setUsersModalOpen(false);
    setContactUser(user);
    setContactSubject("");
    setContactMessage("");
    setContactError(null);
    setContactSuccess(null);
    setContactNotConfigured(false);
  }

  function handleBackToUsersModal() {
    setContactUser(null);
    setUsersModalOpen(true);
  }

  const contactMailtoHref = React.useMemo(() => {
    if (!contactUser?.email) return "#";
    const parts: string[] = [];
    if (contactSubject.trim()) {
      parts.push(`subject=${encodeURIComponent(contactSubject.trim())}`);
    }
    if (contactMessage.trim()) {
      parts.push(`body=${encodeURIComponent(contactMessage.trim())}`);
    }
    return `mailto:${contactUser.email}${parts.length ? `?${parts.join("&")}` : ""}`;
  }, [contactUser, contactSubject, contactMessage]);

  async function handleSendUserEmail(e: React.FormEvent) {
    e.preventDefault();
    if (!contactUser) return;
    setContactSending(true);
    setContactError(null);
    setContactSuccess(null);
    setContactNotConfigured(false);
    try {
      const res = await fetch(`/api/admin/users/${contactUser.id}/email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: contactSubject,
          message: contactMessage,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        provider?: string;
        to?: string;
        code?: string;
        historySaved?: boolean;
        savedToSentFolder?: boolean;
        error?: string;
      };
      if (data.historySaved) {
        setEmailsTotal((prev) => prev + 1);
      }
      if (!res.ok) {
        if (data.code === "not_configured") {
          setContactNotConfigured(true);
        }
        setContactError(data.error || "Échec de l'envoi de l'e-mail.");
        return;
      }
      setContactSuccess(
        `E-mail envoyé à ${data.to || contactUser.email} (${
          data.provider === "preview"
            ? "mode aperçu"
            : data.provider || "serveur"
        })${data.savedToSentFolder ? " • copié dans Envoyés Hostinger" : ""}.`
      );
      setContactSubject("");
      setContactMessage("");
    } catch {
      setContactError("Erreur réseau lors de l'envoi.");
    } finally {
      setContactSending(false);
    }
  }

  async function handleRoleChange(userId: string, role: UserRole) {
    setUpdatingUserId(userId);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      if (res.ok) {
        setUsersList((prev) =>
          prev.map((u) => (u.id === userId ? { ...u, role } : u))
        );
        router.refresh();
      }
    } finally {
      setUpdatingUserId(null);
    }
  }

  async function handleAddPaymentMethod(e: React.FormEvent) {
    e.preventDefault();
    setPmSaving(true);
    setPmFeedback(null);
    try {
      const res = await fetch("/api/admin/payment-methods", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: pmLabel,
          code: pmCode || undefined,
          gateway: pmGateway,
          requiresPhone: pmRequiresPhone,
          apiUrl: pmApiUrl || undefined,
          merchantId: pmMerchantId || undefined,
          secretKey: pmSecretKey || undefined,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setPmFeedback(data.error || "Erreur lors de l'ajout.");
        return;
      }
      setPmLabel("");
      setPmCode("");
      setPmApiUrl("");
      setPmMerchantId("");
      setPmSecretKey("");
      setPmFeedback("Moyen de paiement / passerelle enregistré(e) et activé(e).");
      router.refresh();
    } finally {
      setPmSaving(false);
    }
  }

  async function handleTogglePaymentMethod(pm: AdminPaymentMethodItem) {
    setPmBusyId(pm.id);
    try {
      const res = await fetch(`/api/admin/payment-methods/${pm.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !pm.is_active }),
      });
      if (res.ok) router.refresh();
    } finally {
      setPmBusyId(null);
    }
  }

  async function handleDeletePaymentMethod(id: string) {
    setPmBusyId(id);
    try {
      const res = await fetch(`/api/admin/payment-methods/${id}`, {
        method: "DELETE",
      });
      if (res.ok) router.refresh();
    } finally {
      setPmBusyId(null);
    }
  }

  async function handlePublishAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    setAnnSaving(true);
    setAnnFeedback(null);
    try {
      const res = await fetch("/api/admin/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: annTitle,
          message: annMessage,
          severity: annSeverity,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setAnnFeedback(data.error || "Erreur lors de la publication.");
        return;
      }
      setAnnTitle("");
      setAnnMessage("");
      setAnnFeedback("Message diffusé à tous les clients enregistrés.");
      router.refresh();
    } finally {
      setAnnSaving(false);
    }
  }

  async function handleToggleAnnouncement(item: AnnouncementItem) {
    setAnnBusyId(item.id);
    try {
      const res = await fetch(`/api/admin/announcements/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !item.is_active }),
      });
      if (res.ok) router.refresh();
    } finally {
      setAnnBusyId(null);
    }
  }

  async function handleDeleteAnnouncement(id: string) {
    setAnnBusyId(id);
    try {
      const res = await fetch(`/api/admin/announcements/${id}`, {
        method: "DELETE",
      });
      if (res.ok) router.refresh();
    } finally {
      setAnnBusyId(null);
    }
  }

  return (
    <div className="space-y-8">
      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Users className="size-4 text-primary" />
              Clients inscrits
            </CardDescription>
            <CardTitle className="text-2xl font-bold">{stats.usersCount}</CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Eye className="size-4 text-violet-600" />
              Visites sur le site
            </CardDescription>
            <CardTitle className="text-2xl font-bold">{stats.totalVisits}</CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <ShoppingBag className="size-4 text-primary" />
              Commandes totales
            </CardDescription>
            <CardTitle className="text-2xl font-bold">{stats.ordersCount}</CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Wallet className="size-4 text-emerald-600" />
              Volume ventes
            </CardDescription>
            <CardTitle className="text-xl font-bold">
              {formatMoney(stats.revenueXof, "XOF")}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-xs text-muted-foreground">
            + {formatMoney(stats.revenueUsd, "USD")}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <HelpCircle className="size-4 text-amber-600" />
              Tickets ouverts
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {stats.openTicketsCount}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Pays d'origine des visiteurs (regroupé derrière « Voir les pays ») */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Globe className="size-5 text-violet-600" />
              Pays d&apos;origine des visiteurs ({visitorCountries.length})
            </CardTitle>
            <CardDescription>
              Répartition géographique des {stats.totalVisits} visite{stats.totalVisits > 1 ? "s" : ""} enregistrée{stats.totalVisits > 1 ? "s" : ""} sur le site.
            </CardDescription>
          </div>
          <Button
            type="button"
            onClick={() => setCountriesModalOpen(true)}
            className="shrink-0 gap-2"
          >
            <Globe className="size-4" />
            Voir les pays ({visitorCountries.length})
          </Button>
        </CardHeader>
      </Card>

      {/* Moyens de paiement configurables */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <CreditCard className="size-5 text-violet-600" />
              Passerelles &amp; moyens de paiement
            </CardTitle>
            <CardDescription>
              Dépôts instantanés automatiques via vos passerelles API connectées.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {paymentMethods.length === 0 ? (
              <p className="text-muted-foreground">
                Aucun moyen de paiement configuré en base (méthodes par défaut actives).
              </p>
            ) : (
              paymentMethods.map((pm) => (
                <div
                  key={pm.id}
                  className="space-y-2 rounded-lg border border-border p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold">{pm.label}</p>
                      <p className="text-xs text-muted-foreground">
                        Passerelle :{" "}
                        <span className="font-semibold">{pm.gateway_label}</span> • Code :{" "}
                        <span className="font-mono">{pm.code}</span>
                        {pm.merchant_id_preview
                          ? ` • ID : ${pm.merchant_id_preview}`
                          : ""}
                      </p>
                      {pm.api_url && (
                        <p className="truncate font-mono text-[11px] text-muted-foreground">
                          {pm.api_url}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {pm.has_credentials && (
                        <Badge variant="outline" className="text-[10px]">
                          Clé API configurée
                        </Badge>
                      )}
                      <Badge variant={pm.is_active ? "default" : "secondary"}>
                        {pm.is_active ? "Actif" : "Inactif"}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="xs"
                      variant="outline"
                      disabled={pmBusyId === pm.id}
                      onClick={() => handleTogglePaymentMethod(pm)}
                    >
                      {pm.is_active ? "Désactiver" : "Activer"}
                    </Button>
                    <Button
                      size="xs"
                      variant="ghost"
                      disabled={pmBusyId === pm.id}
                      onClick={() => handleDeletePaymentMethod(pm.id)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="mr-1 size-3" />
                      Supprimer
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              Ajouter une passerelle de paiement
            </CardTitle>
            <CardDescription>
              Connectez une passerelle avec son URL API, son identifiant et sa clé secrète API pour des dépôts instantanés.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddPaymentMethod} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="pm-label">Nom affiché aux clients</Label>
                  <Input
                    id="pm-label"
                    required
                    value={pmLabel}
                    onChange={(e) => setPmLabel(e.target.value)}
                    placeholder="Ex: Wave / Orange Money / KkiaPay"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="pm-gateway">Passerelle</Label>
                  <select
                    id="pm-gateway"
                    value={pmGateway}
                    onChange={(e) =>
                      setPmGateway(e.target.value as GatewayChoice)
                    }
                    className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm font-medium"
                  >
                    <option value="feexpay">FeexPay</option>
                    <option value="fedapay">FedaPay</option>
                    <option value="cinetpay">CinetPay</option>
                    <option value="custom">Autre passerelle API</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="pm-api-url">
                  URL API {pmGateway === "custom" ? "(requis)" : "(optionnel)"}
                </Label>
                <Input
                  id="pm-api-url"
                  type="url"
                  required={pmGateway === "custom"}
                  value={pmApiUrl}
                  onChange={(e) => setPmApiUrl(e.target.value)}
                  placeholder={GATEWAY_DEFAULT_API_URL[pmGateway]}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="pm-merchant-id">
                    Identifiant (Shop ID / Site ID / Merchant ID)
                  </Label>
                  <Input
                    id="pm-merchant-id"
                    value={pmMerchantId}
                    onChange={(e) => setPmMerchantId(e.target.value)}
                    placeholder="Ex: 69964f... ou site_id"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="pm-secret-key">
                    Clé secrète API {pmGateway === "custom" ? "(requis)" : ""}
                  </Label>
                  <Input
                    id="pm-secret-key"
                    type="password"
                    required={pmGateway === "custom"}
                    value={pmSecretKey}
                    onChange={(e) => setPmSecretKey(e.target.value)}
                    placeholder="Clé secrète passerelle"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="pm-code">Code interne (optionnel)</Label>
                  <Input
                    id="pm-code"
                    value={pmCode}
                    onChange={(e) => setPmCode(e.target.value)}
                    placeholder="Auto-généré si vide"
                  />
                </div>
                <label className="flex cursor-pointer items-center gap-2 pt-6 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={pmRequiresPhone}
                    onChange={(e) => setPmRequiresPhone(e.target.checked)}
                    className="size-4 accent-violet-600"
                  />
                  Numéro Mobile Money requis
                </label>
              </div>

              {pmFeedback && (
                <p className="text-xs font-medium text-primary">{pmFeedback}</p>
              )}

              <Button type="submit" disabled={pmSaving} className="gap-1.5">
                {pmSaving ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Plus className="size-4" />
                )}
                Enregistrer &amp; Activer
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Annonces & Messages aux clients */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Megaphone className="size-5 text-violet-600" />
              Messages diffusés aux clients
            </CardTitle>
            <CardDescription>
              Messages visibles par tous les utilisateurs connectés sur le site.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {announcements.length === 0 ? (
              <p className="text-muted-foreground">
                Aucun message publié pour le moment.
              </p>
            ) : (
              announcements.map((ann) => (
                <div
                  key={ann.id}
                  className="space-y-2 rounded-lg border border-border p-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <p className="font-semibold">{ann.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {ann.message}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {formatRelativeDate(ann.created_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="outline">{ann.severity}</Badge>
                      <Badge variant={ann.is_active ? "default" : "secondary"}>
                        {ann.is_active ? "Actif" : "Masqué"}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="xs"
                      variant="outline"
                      disabled={annBusyId === ann.id}
                      onClick={() => handleToggleAnnouncement(ann)}
                    >
                      {ann.is_active ? "Masquer" : "Afficher"}
                    </Button>
                    <Button
                      size="xs"
                      variant="ghost"
                      disabled={annBusyId === ann.id}
                      onClick={() => handleDeleteAnnouncement(ann.id)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="mr-1 size-3" />
                      Supprimer
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              Communiquer un message aux clients
            </CardTitle>
            <CardDescription>
              Informez immédiatement tous les clients enregistrés (mises à jour, incidents paiement, maintenance).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePublishAnnouncement} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="ann-title">Titre</Label>
                  <Input
                    id="ann-title"
                    required
                    value={annTitle}
                    onChange={(e) => setAnnTitle(e.target.value)}
                    placeholder="Ex: Maintenance Mobile Money"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="ann-severity">Niveau</Label>
                  <select
                    id="ann-severity"
                    value={annSeverity}
                    onChange={(e) =>
                      setAnnSeverity(e.target.value as AnnouncementSeverity)
                    }
                    className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm font-medium"
                  >
                    <option value="info">Information</option>
                    <option value="warning">Incident / Alerte</option>
                    <option value="success">Résolu / Mise à jour</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="ann-message">Message</Label>
                <Textarea
                  id="ann-message"
                  required
                  value={annMessage}
                  onChange={(e) => setAnnMessage(e.target.value)}
                  placeholder="Décrivez l'information ou la mise à jour à communiquer à vos clients..."
                />
              </div>

              {annFeedback && (
                <p className="text-xs font-medium text-primary">{annFeedback}</p>
              )}

              <Button type="submit" disabled={annSaving} className="gap-1.5">
                {annSaving ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Megaphone className="size-4" />
                )}
                Diffuser aux clients
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Fournisseurs */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Fournisseurs API v2</CardTitle>
            <CardDescription>
              Grossistes connectés pour l&apos;envoi automatique des commandes.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {providerSyncMsg && (
              <p className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-xs font-medium text-primary">
                {providerSyncMsg}
              </p>
            )}
            {providers.length === 0 ? (
              <p className="text-muted-foreground">Aucun fournisseur configuré.</p>
            ) : (
              providers.map((p) => (
                <div
                  key={p.id}
                  className="space-y-2 rounded-lg border border-border p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold">{p.name}</p>
                      <p className="text-xs text-muted-foreground">{p.api_url}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold">
                        ${Number(p.balance).toFixed(2)}
                      </span>
                      <Badge variant={p.is_active ? "default" : "secondary"}>
                        {p.is_active ? "Actif" : "Inactif"}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="xs"
                      variant="outline"
                      disabled={syncingProviderId === p.id}
                      onClick={() => handleSyncProvider(p.id, false)}
                      className="gap-1"
                    >
                      {syncingProviderId === p.id ? (
                        <Loader2 className="size-3 animate-spin" />
                      ) : (
                        <RefreshCw className="size-3" />
                      )}
                      Solde
                    </Button>
                    <Button
                      size="xs"
                      variant="secondary"
                      disabled={syncingProviderId === p.id}
                      onClick={() => handleSyncProvider(p.id, true)}
                      className="gap-1"
                    >
                      <Download className="size-3" />
                      Importer services (×2.5)
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Ajouter un fournisseur</CardTitle>
            <CardDescription>
              Test de connexion automatique via l&apos;action{" "}
              <code className="font-mono">balance</code>.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProvider} className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="prov-name">Nom</Label>
                <Input
                  id="prov-name"
                  required
                  value={providerName}
                  onChange={(e) => setProviderName(e.target.value)}
                  placeholder="Ex: JustAnotherPanel"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="prov-url">URL API v2</Label>
                <Input
                  id="prov-url"
                  type="url"
                  required
                  value={providerUrl}
                  onChange={(e) => setProviderUrl(e.target.value)}
                  placeholder="https://justanotherpanel.com/api/v2"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="prov-key">Clé API</Label>
                <Input
                  id="prov-key"
                  type="password"
                  required
                  value={providerKey}
                  onChange={(e) => setProviderKey(e.target.value)}
                  placeholder="Clé secrète fournisseur"
                />
              </div>
              {providerFeedback && (
                <p className="text-xs font-medium text-primary">
                  {providerFeedback}
                </p>
              )}
              <Button type="submit" disabled={providerSaving} className="gap-1.5">
                {providerSaving ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Plus className="size-4" />
                )}
                Enregistrer &amp; Vérifier
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Gestion Tarifs Catalogue */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Tarification des services</CardTitle>
          <CardDescription>
            Ajustez vos prix de vente pour 1 000 en FCFA (XOF) et USD.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {services.map((svc) => {
            const edit = rateEdits[svc.id];
            const xofVal = edit?.xof ?? String(svc.sale_rate_xof);
            const usdVal = edit?.usd ?? String(svc.sale_rate_usd);

            return (
              <div
                key={svc.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3 text-sm"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="uppercase">
                      {svc.platform}
                    </Badge>
                    <span className="truncate font-semibold">{svc.name}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Coût achat : ${Number(svc.cost_rate).toFixed(2)} / 1 000
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    type="number"
                    className="h-8 w-24 text-xs"
                    value={xofVal}
                    aria-label={`Prix XOF pour ${svc.name}`}
                    onChange={(e) =>
                      setRateEdits((prev) => ({
                        ...prev,
                        [svc.id]: { xof: e.target.value, usd: usdVal },
                      }))
                    }
                  />
                  <span className="text-xs text-muted-foreground">FCFA</span>
                  <Input
                    type="number"
                    step="0.05"
                    className="h-8 w-20 text-xs"
                    value={usdVal}
                    aria-label={`Prix USD pour ${svc.name}`}
                    onChange={(e) =>
                      setRateEdits((prev) => ({
                        ...prev,
                        [svc.id]: { xof: xofVal, usd: e.target.value },
                      }))
                    }
                  />
                  <span className="text-xs text-muted-foreground">USD</span>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={savingServiceId === svc.id}
                    onClick={() => handleUpdateService(svc)}
                  >
                    {savingServiceId === svc.id ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Save className="size-3.5" />
                    )}
                  </Button>
                  <Button
                    size="sm"
                    variant={svc.is_active ? "secondary" : "destructive"}
                    disabled={savingServiceId === svc.id}
                    onClick={() => handleUpdateService(svc, true)}
                  >
                    {svc.is_active ? "Actif" : "Inactif"}
                  </Button>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Clients & Revendeurs (regroupés dans « Voir les utilisateurs ») */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Users className="size-5 text-violet-600" />
              Clients &amp; Utilisateurs inscrits ({stats.usersCount})
            </CardTitle>
            <CardDescription>
              Consultez la liste complète des e-mails inscrits, leur solde et attribuez les rôles <code className="font-mono">reseller</code> ou <code className="font-mono">admin</code>.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleOpenEmailsHistoryModal}
              className="shrink-0 gap-2 border-violet-500/30 text-violet-700 hover:bg-violet-500/10 dark:text-violet-300"
            >
              <History className="size-4" />
              E-mails envoyés ({emailsTotal})
            </Button>
            <Button
              type="button"
              onClick={handleOpenUsersModal}
              className="shrink-0 gap-2"
            >
              <Users className="size-4" />
              Voir les utilisateurs ({stats.usersCount})
            </Button>
          </div>
        </CardHeader>
      </Card>

      {/* Tickets Support */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Tickets Support récents</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5 text-sm">
          {tickets.length === 0 ? (
            <p className="text-muted-foreground">Aucun ticket.</p>
          ) : (
            tickets.map((t) => (
              <div
                key={t.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3"
              >
                <div>
                  <p className="font-semibold">{t.subject}</p>
                  <p className="text-xs text-muted-foreground">{t.message}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{t.status}</Badge>
                  {t.status !== "answered" && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={updatingTicketId === t.id}
                      onClick={() => handleTicketStatus(t.id, "answered")}
                    >
                      <Check className="mr-1 size-3.5" />
                      Répondu
                    </Button>
                  )}
                  {t.status !== "closed" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={updatingTicketId === t.id}
                      onClick={() => handleTicketStatus(t.id, "closed")}
                    >
                      Fermer
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Commandes récentes */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">25 dernières commandes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {orders.length === 0 ? (
            <p className="text-muted-foreground">Aucune commande enregistrée.</p>
          ) : (
            orders.map((o) => (
              <div
                key={o.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3"
              >
                <div>
                  <span className="font-mono text-xs">#{o.id.slice(0, 8)}</span>{" "}
                  <span className="text-xs text-muted-foreground">
                    • Ext: {o.external_order_id || "—"} • Qté:{" "}
                    {o.quantity.toLocaleString("fr-FR")} •{" "}
                    {formatRelativeDate(o.created_at)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{o.status}</Badge>
                  <span className="font-semibold">
                    {formatMoney(
                      Number(o.amount_charged),
                      o.currency === "USD" ? "USD" : "XOF"
                    )}
                  </span>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Modale Liste des utilisateurs inscrits */}
      <Dialog
        open={usersModalOpen}
        onOpenChange={setUsersModalOpen}
        contentClassName="max-w-2xl"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="size-5 text-violet-600" />
            Utilisateurs inscrits ({usersTotal})
          </DialogTitle>
          <DialogDescription>
            Recherchez un utilisateur par e-mail ou nom, gérez son rôle ou contactez-le individuellement par e-mail.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void loadUsers(usersQuery, 1);
            }}
            className="flex items-center gap-2"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={usersQuery}
                onChange={(e) => setUsersQuery(e.target.value)}
                placeholder="Rechercher un e-mail ou nom..."
                className="pl-9"
              />
            </div>
            <Button type="submit" size="sm" disabled={usersLoading}>
              Rechercher
            </Button>
          </form>

          {usersError && (
            <p className="text-xs font-medium text-destructive">{usersError}</p>
          )}

          <div className="max-h-[55dvh] space-y-2 overflow-y-auto pr-1 text-sm">
            {usersLoading ? (
              <div className="flex items-center justify-center gap-2 py-8 text-xs text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                Chargement des utilisateurs...
              </div>
            ) : usersList.length === 0 ? (
              <p className="py-8 text-center text-xs text-muted-foreground">
                Aucun utilisateur trouvé.
              </p>
            ) : (
              usersList.map((u) => (
                <div
                  key={u.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">
                      {u.email || u.full_name || u.id.slice(0, 8)}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {u.full_name ? `${u.full_name} • ` : ""}
                      Solde : {formatMoney(Number(u.balance_xof), "XOF")} /{" "}
                      {formatMoney(Number(u.balance_usd), "USD")} •{" "}
                      {formatRelativeDate(u.created_at)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      disabled={!u.email}
                      onClick={() => handleOpenContactUser(u)}
                      title={
                        u.email
                          ? `Contacter ${u.email}`
                          : "Aucune adresse e-mail disponible"
                      }
                      className="gap-1.5 border-violet-500/30 text-violet-700 hover:bg-violet-500/10 dark:text-violet-300"
                    >
                      <Mail className="size-3.5" />
                      Contacter
                    </Button>
                    <select
                      aria-label={`Rôle pour ${u.email ?? u.id}`}
                      disabled={updatingUserId === u.id}
                      value={u.role}
                      onChange={(e) =>
                        handleRoleChange(u.id, e.target.value as UserRole)
                      }
                      className="h-8 rounded-md border border-input bg-background px-2 text-xs font-medium"
                    >
                      <option value="customer">customer</option>
                      <option value="reseller">reseller</option>
                      <option value="admin">admin</option>
                    </select>
                  </div>
                </div>
              ))
            )}
          </div>

          {usersTotalPages > 1 && (
            <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
              <span>
                Page {usersPage} sur {usersTotalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  disabled={usersLoading || usersPage <= 1}
                  onClick={() => void loadUsers(usersQuery, usersPage - 1)}
                >
                  Précédent
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  disabled={usersLoading || usersPage >= usersTotalPages}
                  onClick={() => void loadUsers(usersQuery, usersPage + 1)}
                >
                  Suivant
                </Button>
              </div>
            </div>
          )}
        </div>
      </Dialog>

      {/* Modale Contacter un utilisateur par e-mail */}
      <Dialog
        open={Boolean(contactUser)}
        onOpenChange={(open) => {
          if (!open) setContactUser(null);
        }}
        contentClassName="max-w-lg"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="size-5 text-violet-600" />
            Contacter l&apos;utilisateur par e-mail
          </DialogTitle>
          <DialogDescription>
            Destinataire :{" "}
            <span className="font-semibold text-foreground">
              {contactUser?.full_name ? `${contactUser.full_name} — ` : ""}
              {contactUser?.email ?? "E-mail indisponible"}
            </span>
            <span className="mt-0.5 block text-xs text-muted-foreground">
              Expéditeur :{" "}
              <span className="font-mono text-foreground">{senderEmail}</span>
            </span>
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSendUserEmail} className="space-y-4">
          {!emailConfigured && (
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
              L&apos;envoi direct depuis le serveur nécessite{" "}
              <code className="font-mono">RESEND_API_KEY</code> ou{" "}
              <code className="font-mono">SMTP_HOST</code> /{" "}
              <code className="font-mono">SMTP_USER</code> /{" "}
              <code className="font-mono">SMTP_PASS</code> dans Vercel. En
              attendant, vous pouvez utiliser{" "}
              <span className="font-semibold">Ouvrir dans ma messagerie</span>{" "}
              ci-dessous.
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="contact-user-subject">Objet</Label>
            <Input
              id="contact-user-subject"
              required
              minLength={2}
              value={contactSubject}
              onChange={(e) => setContactSubject(e.target.value)}
              placeholder="Ex : Mise à jour sur votre compte IziBooster"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="contact-user-message">Message</Label>
            <Textarea
              id="contact-user-message"
              required
              minLength={3}
              rows={5}
              value={contactMessage}
              onChange={(e) => setContactMessage(e.target.value)}
              placeholder="Rédigez votre message personnalisé pour ce client..."
            />
          </div>

          {contactError && (
            <div className="space-y-1 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">
              <p className="font-medium">{contactError}</p>
              {contactNotConfigured && (
                <p className="text-muted-foreground">
                  Cliquez sur « Ouvrir dans ma messagerie » pour envoyer
                  immédiatement avec votre application mail.
                </p>
              )}
            </div>
          )}

          {contactSuccess && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              <span>{contactSuccess}</span>
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={handleOpenEmailsHistoryModal}
                className="gap-1 border-emerald-500/40 bg-background/80 text-emerald-700 dark:text-emerald-300"
              >
                <History className="size-3.5" />
                Voir l&apos;historique
              </Button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={handleBackToUsersModal}
              className="gap-1.5"
            >
              <ArrowLeft className="size-4" />
              Retour aux utilisateurs
            </Button>

            <div className="flex flex-wrap items-center gap-2">
              {contactUser?.email && (
                <a
                  href={contactMailtoHref}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-input bg-background px-3 text-xs font-medium transition hover:bg-muted"
                >
                  <ExternalLink className="size-3.5" />
                  Ouvrir dans ma messagerie
                </a>
              )}
              <Button
                type="submit"
                size="sm"
                disabled={contactSending || !contactUser?.email}
                className="gap-1.5"
              >
                {contactSending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Send className="size-4" />
                )}
                Envoyer l&apos;e-mail
              </Button>
            </div>
          </div>
        </form>
      </Dialog>

      {/* Modale Historique des e-mails envoyés */}
      <Dialog
        open={emailsModalOpen}
        onOpenChange={setEmailsModalOpen}
        contentClassName="max-w-3xl"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="size-5 text-violet-600" />
            E-mails envoyés ({emailsTotal})
          </DialogTitle>
          <DialogDescription>
            Historique complet des messages envoyés individuellement depuis votre panneau administrateur.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void loadSentEmails(emailsQuery, 1);
            }}
            className="flex items-center gap-2"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={emailsQuery}
                onChange={(e) => setEmailsQuery(e.target.value)}
                placeholder="Rechercher par destinataire, objet ou message..."
                className="pl-9"
              />
            </div>
            <Button type="submit" size="sm" disabled={emailsLoading}>
              Rechercher
            </Button>
          </form>

          {emailsTableMissing && (
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
              La table <code className="font-mono">admin_emails</code> n&apos;est
              pas encore créée sur Supabase. Exécutez la migration{" "}
              <code className="font-mono">
                supabase/migrations/007_admin_emails.sql
              </code>{" "}
              dans votre SQL Editor Supabase pour commencer l&apos;enregistrement.
            </div>
          )}

          {emailsError && (
            <p className="text-xs font-medium text-destructive">{emailsError}</p>
          )}

          <div className="max-h-[55dvh] space-y-2.5 overflow-y-auto pr-1 text-sm">
            {emailsLoading ? (
              <div className="flex items-center justify-center gap-2 py-8 text-xs text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                Chargement de l&apos;historique...
              </div>
            ) : emailsList.length === 0 ? (
              <p className="py-8 text-center text-xs text-muted-foreground">
                Aucun e-mail enregistré pour le moment.
              </p>
            ) : (
              emailsList.map((item) => (
                <div
                  key={item.id}
                  className="space-y-2 rounded-xl border border-border p-3.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-semibold">
                          {item.recipient_name
                            ? `${item.recipient_name} (${item.recipient_email})`
                            : item.recipient_email}
                        </span>
                        <Badge
                          variant={
                            item.status === "sent" ? "default" : "destructive"
                          }
                          className="text-[10px]"
                        >
                          {item.status === "sent" ? "Envoyé" : "Échec"}
                        </Badge>
                        <Badge variant="outline" className="text-[10px] uppercase">
                          {item.provider}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        De : <span className="font-mono">{item.sender_email}</span>{" "}
                        • {formatRelativeDate(item.created_at)} (
                        {new Date(item.created_at).toLocaleString("fr-FR")})
                      </p>
                    </div>

                    {item.recipient_user_id && (
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        onClick={() =>
                          handleOpenContactUser({
                            id: item.recipient_user_id as string,
                            email: item.recipient_email,
                            full_name: item.recipient_name,
                            role: "customer",
                            balance_xof: 0,
                            balance_usd: 0,
                            created_at: item.created_at,
                          })
                        }
                        className="shrink-0 gap-1"
                      >
                        <Mail className="size-3.5" />
                        Recontacter
                      </Button>
                    )}
                  </div>

                  <div className="rounded-lg bg-muted/40 p-2.5 text-xs">
                    <p className="font-semibold text-foreground">
                      Objet : {item.subject}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-muted-foreground">
                      {item.message}
                    </p>
                    {item.error_message && (
                      <p className="mt-1.5 font-medium text-destructive">
                        Erreur : {item.error_message}
                      </p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {emailsTotalPages > 1 && (
            <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
              <span>
                Page {emailsPage} sur {emailsTotalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  disabled={emailsLoading || emailsPage <= 1}
                  onClick={() => void loadSentEmails(emailsQuery, emailsPage - 1)}
                >
                  Précédent
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  disabled={emailsLoading || emailsPage >= emailsTotalPages}
                  onClick={() => void loadSentEmails(emailsQuery, emailsPage + 1)}
                >
                  Suivant
                </Button>
              </div>
            </div>
          )}
        </div>
      </Dialog>

      {/* Modale Pays d'origine des visiteurs */}
      <Dialog
        open={countriesModalOpen}
        onOpenChange={setCountriesModalOpen}
        contentClassName="max-w-2xl"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Globe className="size-5 text-violet-600" />
            Pays d&apos;origine des visiteurs ({visitorCountries.length})
          </DialogTitle>
          <DialogDescription>
            Répartition géographique des {stats.totalVisits} visite{stats.totalVisits > 1 ? "s" : ""} enregistrée{stats.totalVisits > 1 ? "s" : ""} sur le site.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={countryQuery}
              onChange={(e) => setCountryQuery(e.target.value)}
              placeholder="Rechercher un pays ou un code (ex: Bénin, BJ)..."
              className="pl-9"
            />
          </div>

          <div className="max-h-[55dvh] space-y-2 overflow-y-auto pr-1 text-sm">
            {filteredCountries.length === 0 ? (
              <p className="py-8 text-center text-xs text-muted-foreground">
                {visitorCountries.length === 0
                  ? "Aucune visite géolocalisée enregistrée pour le moment."
                  : "Aucun pays ne correspond à votre recherche."}
              </p>
            ) : (
              filteredCountries.map((item) => {
                const total = Math.max(1, stats.totalVisits);
                const pct = Math.round((item.visits / total) * 100);
                const countryLabel =
                  item.countryCode === "XX"
                    ? "Origine inconnue"
                    : getCountryDisplayName(item.countryCode, "fr");

                return (
                  <div
                    key={item.countryCode}
                    className="space-y-1.5 rounded-xl border border-border p-3"
                  >
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="flex items-center gap-2 font-semibold">
                        <span className="text-base leading-none">
                          {countryCodeToFlagEmoji(item.countryCode)}
                        </span>
                        <span className="truncate">{countryLabel}</span>
                        <span className="font-mono text-xs text-muted-foreground">
                          ({item.countryCode})
                        </span>
                      </span>
                      <span className="shrink-0 text-xs font-bold text-muted-foreground">
                        {item.visits} visite{item.visits > 1 ? "s" : ""} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-violet-100 dark:bg-violet-950/60">
                      <div
                        className="h-full rounded-full bg-violet-600"
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </Dialog>
    </div>
  );
}
