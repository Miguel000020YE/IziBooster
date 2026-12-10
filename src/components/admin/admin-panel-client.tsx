"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Download,
  HelpCircle,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  ShoppingBag,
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
import { formatMoney, formatRelativeDate } from "@/lib/format";
import type { Database, TicketStatus, UserRole } from "@/types/database";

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

interface AdminPanelClientProps {
  stats: {
    usersCount: number;
    ordersCount: number;
    revenueXof: number;
    revenueUsd: number;
    openTicketsCount: number;
  };
  providers: ProviderItem[];
  services: ServiceItem[];
  orders: OrderItem[];
  tickets: TicketItem[];
  users: UserItem[];
}

export function AdminPanelClient({
  stats,
  providers,
  services,
  orders,
  tickets,
  users,
}: AdminPanelClientProps) {
  const router = useRouter();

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

  return (
    <div className="space-y-8">
      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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

      {/* Fournisseurs SMM */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Fournisseurs SMM API v2</CardTitle>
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
            <CardTitle className="text-lg">Ajouter un fournisseur SMM</CardTitle>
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
