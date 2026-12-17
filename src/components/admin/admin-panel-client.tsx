"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  CreditCard,
  Download,
  Eye,
  Globe,
  HelpCircle,
  Loader2,
  Megaphone,
  Plus,
  RefreshCw,
  Save,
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
  requires_phone: boolean;
  instructions: string | null;
  is_active: boolean;
  sort_order: number;
  has_credentials: boolean;
}

export interface PendingDepositItem {
  id: string;
  amount: number;
  currency: "XOF" | "USD";
  payment_method: string | null;
  payment_gateway: string | null;
  gateway_reference: string | null;
  created_at: string;
  profiles?: { email: string | null; full_name: string | null } | null;
}

type AnnouncementItem = Database["public"]["Tables"]["announcements"]["Row"];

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
  pendingDeposits: PendingDepositItem[];
  announcements: AnnouncementItem[];
  providers: ProviderItem[];
  services: ServiceItem[];
  orders: OrderItem[];
  tickets: TicketItem[];
  users: UserItem[];
}

export function AdminPanelClient({
  stats,
  visitorCountries,
  paymentMethods,
  pendingDeposits,
  announcements,
  providers,
  services,
  orders,
  tickets,
  users,
}: AdminPanelClientProps) {
  const router = useRouter();

  // État Ajout Moyen de paiement
  const [pmLabel, setPmLabel] = React.useState("");
  const [pmCode, setPmCode] = React.useState("");
  const [pmGateway, setPmGateway] =
    React.useState<PaymentGatewayKind>("feexpay");
  const [pmRequiresPhone, setPmRequiresPhone] = React.useState(true);
  const [pmInstructions, setPmInstructions] = React.useState("");
  const [pmApiKey, setPmApiKey] = React.useState("");
  const [pmShopId, setPmShopId] = React.useState("");
  const [pmSecretKey, setPmSecretKey] = React.useState("");
  const [pmSiteId, setPmSiteId] = React.useState("");
  const [pmSaving, setPmSaving] = React.useState(false);
  const [pmFeedback, setPmFeedback] = React.useState<string | null>(null);
  const [pmBusyId, setPmBusyId] = React.useState<string | null>(null);
  const [depositBusyId, setDepositBusyId] = React.useState<string | null>(null);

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

  async function handleRoleChange(userId: string, role: UserRole) {
    setUpdatingUserId(userId);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      if (res.ok) {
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
          instructions: pmInstructions || undefined,
          apiKey: pmApiKey || undefined,
          shopId: pmShopId || undefined,
          secretKey: pmSecretKey || undefined,
          siteId: pmSiteId || undefined,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setPmFeedback(data.error || "Erreur lors de l'ajout.");
        return;
      }
      setPmLabel("");
      setPmCode("");
      setPmInstructions("");
      setPmApiKey("");
      setPmShopId("");
      setPmSecretKey("");
      setPmSiteId("");
      setPmFeedback("Moyen de paiement ajouté et activé.");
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

  async function handleDepositAction(
    depositId: string,
    action: "approve" | "reject"
  ) {
    setDepositBusyId(depositId);
    try {
      const res = await fetch(`/api/admin/deposits/${depositId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (res.ok) router.refresh();
    } finally {
      setDepositBusyId(null);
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

      {/* Pays d'origine des visiteurs */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Globe className="size-5 text-violet-600" />
            Pays d&apos;origine des visiteurs
          </CardTitle>
          <CardDescription>
            Répartition géographique des visites enregistrées sur le site ({stats.totalVisits} visite{stats.totalVisits > 1 ? "s" : ""}).
          </CardDescription>
        </CardHeader>
        <CardContent>
          {visitorCountries.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Aucune visite géolocalisée enregistrée pour le moment.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {visitorCountries.map((item) => {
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
                      </span>
                      <span className="shrink-0 text-xs font-bold text-muted-foreground">
                        {item.visits} ({pct}%)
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
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Moyens de paiement configurables */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <CreditCard className="size-5 text-violet-600" />
              Moyens de paiement
            </CardTitle>
            <CardDescription>
              Activez, désactivez ou supprimez les moyens de paiement proposés aux clients.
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
                    <div>
                      <p className="font-semibold">{pm.label}</p>
                      <p className="text-xs text-muted-foreground">
                        Code: <span className="font-mono">{pm.code}</span> • Passerelle:{" "}
                        <span className="uppercase">{pm.gateway}</span>
                        {pm.requires_phone ? " • Téléphone requis" : ""}
                      </p>
                      {pm.instructions && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {pm.instructions}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {pm.has_credentials && (
                        <Badge variant="outline" className="text-[10px]">
                          Clés perso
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

            {pendingDeposits.length > 0 && (
              <div className="space-y-2 border-t border-border pt-3">
                <p className="text-xs font-bold uppercase tracking-wider text-amber-600">
                  Recharges en attente de validation ({pendingDeposits.length})
                </p>
                {pendingDeposits.map((dep) => (
                  <div
                    key={dep.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300/60 bg-amber-50/40 p-2.5 text-xs dark:border-amber-700/50 dark:bg-amber-950/20"
                  >
                    <div>
                      <p className="font-semibold">
                        {formatMoney(Number(dep.amount), dep.currency)} •{" "}
                        {dep.payment_method || dep.payment_gateway}
                      </p>
                      <p className="text-muted-foreground">
                        {dep.profiles?.email || "Client"} •{" "}
                        <span className="font-mono">{dep.gateway_reference}</span>
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      <Button
                        size="xs"
                        disabled={depositBusyId === dep.id}
                        onClick={() => handleDepositAction(dep.id, "approve")}
                      >
                        Valider &amp; Créditer
                      </Button>
                      <Button
                        size="xs"
                        variant="outline"
                        disabled={depositBusyId === dep.id}
                        onClick={() => handleDepositAction(dep.id, "reject")}
                      >
                        Rejeter
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Ajouter un moyen de paiement</CardTitle>
            <CardDescription>
              Ajoutez directement une passerelle ou un moyen de paiement manuel sur le site.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddPaymentMethod} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="pm-label">Nom affiché</Label>
                  <Input
                    id="pm-label"
                    required
                    value={pmLabel}
                    onChange={(e) => setPmLabel(e.target.value)}
                    placeholder="Ex: Wave Sénégal / USDT TRC20"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="pm-code">Code (optionnel)</Label>
                  <Input
                    id="pm-code"
                    value={pmCode}
                    onChange={(e) => setPmCode(e.target.value)}
                    placeholder="Ex: wave_sn (auto si vide)"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="pm-gateway">Passerelle</Label>
                  <select
                    id="pm-gateway"
                    value={pmGateway}
                    onChange={(e) =>
                      setPmGateway(e.target.value as PaymentGatewayKind)
                    }
                    className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm font-medium"
                  >
                    <option value="feexpay">FeexPay</option>
                    <option value="fedapay">FedaPay</option>
                    <option value="cinetpay">CinetPay</option>
                    <option value="manual">Paiement manuel / Direct</option>
                  </select>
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

              <div className="space-y-1">
                <Label htmlFor="pm-instructions">
                  Instructions pour le client (optionnel)
                </Label>
                <Input
                  id="pm-instructions"
                  value={pmInstructions}
                  onChange={(e) => setPmInstructions(e.target.value)}
                  placeholder="Ex: Envoyez au +229... ou suivez la validation"
                />
              </div>

              {pmGateway === "feexpay" && (
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input
                    type="password"
                    value={pmApiKey}
                    onChange={(e) => setPmApiKey(e.target.value)}
                    placeholder="Clé API FeexPay (optionnel)"
                  />
                  <Input
                    value={pmShopId}
                    onChange={(e) => setPmShopId(e.target.value)}
                    placeholder="Shop ID FeexPay (optionnel)"
                  />
                </div>
              )}
              {pmGateway === "fedapay" && (
                <Input
                  type="password"
                  value={pmSecretKey}
                  onChange={(e) => setPmSecretKey(e.target.value)}
                  placeholder="Clé secrète FedaPay (optionnel)"
                />
              )}
              {pmGateway === "cinetpay" && (
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input
                    type="password"
                    value={pmApiKey}
                    onChange={(e) => setPmApiKey(e.target.value)}
                    placeholder="API Key CinetPay (optionnel)"
                  />
                  <Input
                    value={pmSiteId}
                    onChange={(e) => setPmSiteId(e.target.value)}
                    placeholder="Site ID CinetPay (optionnel)"
                  />
                </div>
              )}

              {pmFeedback && (
                <p className="text-xs font-medium text-primary">{pmFeedback}</p>
              )}

              <Button type="submit" disabled={pmSaving} className="gap-1.5">
                {pmSaving ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Plus className="size-4" />
                )}
                Enregistrer le moyen de paiement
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

      {/* Clients & Revendeurs */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Clients &amp; Revendeurs récents</CardTitle>
          <CardDescription>
            Attribuez le rôle <code className="font-mono">reseller</code> ou{" "}
            <code className="font-mono">admin</code> à vos comptes.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2.5 text-sm">
          {users.length === 0 ? (
            <p className="text-muted-foreground">Aucun utilisateur inscrit.</p>
          ) : (
            users.map((u) => (
              <div
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3"
              >
                <div>
                  <p className="font-semibold">
                    {u.full_name || u.email || u.id.slice(0, 8)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {u.email} • Solde : {formatMoney(Number(u.balance_xof), "XOF")} /{" "}
                    {formatMoney(Number(u.balance_usd), "USD")}
                  </p>
                </div>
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
            ))
          )}
        </CardContent>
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
    </div>
  );
}
