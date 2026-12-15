"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  HelpCircle,
  History,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Users,
  Wallet,
} from "lucide-react";
import { SignOutConfirmDialog } from "@/components/auth/sign-out-confirm-dialog";
import { useAppPreferences } from "@/components/providers/app-preferences";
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
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { RechargeModal } from "@/components/wallet/recharge-modal";
import { formatMoney, formatRelativeDate, formatServiceTitle } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { Database, OrderStatus } from "@/types/database";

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
type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];

interface DashboardClientProps {
  profile: ProfileRow;
  orders: OrderWithService[];
  transactions: TransactionRow[];
  tickets: TicketRow[];
  referralCount: number;
  initialRechargeOpen?: boolean;
  initialRechargeAmount?: number;
}

const ORDER_STATUS_STYLE: Record<
  OrderStatus,
  { label: string; className: string }
> = {
  pending: {
    label: "En attente",
    className: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  },
  processing: {
    label: "En traitement",
    className: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  },
  in_progress: {
    label: "En cours",
    className: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
  },
  completed: {
    label: "Terminée",
    className: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  },
  partial: {
    label: "Partielle",
    className: "bg-orange-500/15 text-orange-700 dark:text-orange-300",
  },
  canceled: {
    label: "Annulée",
    className: "bg-destructive/15 text-destructive",
  },
};

export function DashboardClient({
  profile,
  orders,
  transactions,
  tickets,
  referralCount,
  initialRechargeOpen = false,
  initialRechargeAmount,
}: DashboardClientProps) {
  const router = useRouter();
  const { currency } = useAppPreferences();

  const [tab, setTab] = React.useState<
    "orders" | "transactions" | "affiliate" | "support"
  >("orders");
  const [rechargeOpen, setRechargeOpen] = React.useState(initialRechargeOpen);
  const [signOutConfirmOpen, setSignOutConfirmOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);
  const [refillLoadingId, setRefillLoadingId] = React.useState<string | null>(
    null
  );
  const [copiedRef, setCopiedRef] = React.useState(false);

  // Support ticket state
  const [ticketSubject, setTicketSubject] = React.useState("");
  const [ticketOrderIds, setTicketOrderIds] = React.useState("");
  const [ticketMessage, setTicketMessage] = React.useState("");
  const [ticketSubmitting, setTicketSubmitting] = React.useState(false);
  const [ticketFeedback, setTicketFeedback] = React.useState<string | null>(
    null
  );

  const referralUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/inscription?ref=${profile.referral_code}`
      : `/inscription?ref=${profile.referral_code}`;

  const totalCommissions = transactions
    .filter((t) => t.type === "referral_commission" && t.status === "completed")
    .reduce((acc, t) => acc + Number(t.amount), 0);

  async function handleCopyReferral() {
    try {
      await navigator.clipboard.writeText(referralUrl);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 2000);
    } catch {
      // ignore
    }
  }

  async function handleRequestRefill(orderId: string) {
    setRefillLoadingId(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}/refill`, {
        method: "POST",
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setRefillLoadingId(null);
    }
  }

  async function handleCreateTicket(e: React.FormEvent) {
    e.preventDefault();
    setTicketSubmitting(true);
    setTicketFeedback(null);
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: ticketSubject,
          orderIds: ticketOrderIds,
          message: ticketMessage,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setTicketFeedback(data.error || "Erreur lors de l'envoi.");
        return;
      }
      setTicketSubject("");
      setTicketOrderIds("");
      setTicketMessage("");
      setTicketFeedback("Ticket créé avec succès ! Notre équipe vous répond rapidement.");
      router.refresh();
    } finally {
      setTicketSubmitting(false);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      setSignOutConfirmOpen(false);
      router.push("/connexion");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* En-tête utilisateur & Wallet */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Bonjour, {profile.full_name || profile.email}
          </h1>
          <p className="text-sm text-muted-foreground">
            Gérez votre portefeuille, vos commandes et vos gains d&apos;affiliation.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {profile.role === "admin" && (
            <Link
              href="/admin"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-violet-300 bg-violet-50 px-3.5 text-sm font-semibold text-violet-700 transition-colors hover:bg-violet-100"
            >
              <ShieldCheck className="size-4 text-violet-600" />
              Panel Admin
            </Link>
          )}
          <Link
            href="/#commander"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-sm font-medium hover:bg-muted"
          >
            <Plus className="size-4" />
            Nouvelle commande
          </Link>
          <Button variant="ghost" size="sm" onClick={() => setSignOutConfirmOpen(true)}>
            <LogOut className="mr-1.5 size-4" />
            Déconnexion
          </Button>
        </div>
      </div>

      {/* Cartes Wallet & Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-primary/30 bg-primary/5 md:col-span-2">
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardDescription className="flex items-center gap-1.5 font-medium text-foreground">
                <Wallet className="size-4 text-primary" />
                Portefeuille prépayé
              </CardDescription>
              <CardTitle className="mt-2 text-3xl font-bold tracking-tight">
                {formatMoney(
                  currency === "USD"
                    ? Number(profile.balance_usd)
                    : Number(profile.balance_xof),
                  currency
                )}
              </CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">
                Solde secondaire :{" "}
                {currency === "USD"
                  ? formatMoney(Number(profile.balance_xof), "XOF")
                  : formatMoney(Number(profile.balance_usd), "USD")}
              </p>
            </div>
            <Button
              size="lg"
              className="gap-2 shadow-sm"
              onClick={() => setRechargeOpen(true)}
            >
              <Plus className="size-4" />
              Recharger
            </Button>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <CardDescription className="flex items-center gap-1.5">
              <Users className="size-4 text-primary" />
              Affiliation (7%)
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {referralCount} filleul{referralCount > 1 ? "s" : ""}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-muted-foreground">
            <p>
              Gains cumulés :{" "}
              <span className="font-semibold text-foreground">
                {formatMoney(totalCommissions, "XOF")}
              </span>
            </p>
            <Button
              variant="outline"
              size="sm"
              className="w-full gap-1.5"
              onClick={handleCopyReferral}
            >
              {copiedRef ? (
                <>
                  <Check className="size-3.5 text-emerald-600" />
                  Lien copié !
                </>
              ) : (
                <>
                  <Copy className="size-3.5" />
                  Copier mon lien ({profile.referral_code})
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Navigation par onglets */}
      <div className="flex flex-wrap gap-2 border-b border-violet-100 pb-3">
        {[
          { id: "orders", label: `Commandes (${orders.length})`, icon: ShoppingBag },
          { id: "transactions", label: `Transactions (${transactions.length})`, icon: History },
          { id: "affiliate", label: "Affiliation", icon: Users },
          { id: "support", label: `Support (${tickets.length})`, icon: HelpCircle },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() =>
                setTab(item.id as "orders" | "transactions" | "affiliate" | "support")
              }
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold transition-all ${
                active
                  ? "border-violet-600 bg-violet-600 text-white shadow-xs"
                  : "border-violet-200 bg-white text-[#5b5478] hover:border-violet-400 hover:bg-violet-50 hover:text-violet-800"
              }`}
            >
              <Icon className="size-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Contenu Onglet Commandes */}
      {tab === "orders" && (
        <div className="space-y-3">
          {orders.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
                <ShoppingBag className="size-8 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Vous n&apos;avez encore passé aucune commande.
                </p>
                <Link
                  href="/#commander"
                  className="inline-flex h-9 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground"
                >
                  Lancer ma première commande
                </Link>
              </CardContent>
            </Card>
          ) : (
            orders.map((order) => {
              const statusMeta = ORDER_STATUS_STYLE[order.status];
              const delivered = Math.max(0, order.quantity - order.remains);
              const progressPct =
                order.status === "completed"
                  ? 100
                  : order.quantity > 0
                  ? Math.round((delivered / order.quantity) * 100)
                  : 0;
              const canRefill =
                Boolean(order.services?.refill_available) &&
                (order.status === "completed" || order.status === "partial") &&
                order.refill_status === "none";

              return (
                <Card key={order.id}>
                  <CardContent className="flex flex-col gap-4 pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge className={statusMeta.className}>
                          {statusMeta.label}
                        </Badge>
                        {order.services?.platform && (
                          <Badge variant="outline" className="uppercase">
                            {order.services.platform}
                          </Badge>
                        )}
                        <span className="text-xs text-muted-foreground">
                          #{order.id.slice(0, 8)} • {formatRelativeDate(order.created_at)}
                        </span>
                      </div>
                      <p className="font-semibold">
                        {order.services?.name
                          ? formatServiceTitle(order.services.name)
                          : "Service"}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {order.target_url}
                      </p>
                      <div className="max-w-md space-y-1">
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>
                            Livraison : {delivered.toLocaleString("fr-FR")} /{" "}
                            {order.quantity.toLocaleString("fr-FR")}
                          </span>
                          <span>{progressPct}%</span>
                        </div>
                        <Progress value={progressPct} />
                      </div>
                    </div>

                    <div className="flex flex-row items-center justify-between gap-3 sm:flex-col sm:items-end">
                      <span className="text-base font-bold">
                        {formatMoney(
                          Number(order.amount_charged),
                          order.currency === "USD" ? "USD" : "XOF"
                        )}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={
                            order.services?.platform && order.service_id
                              ? `/?platform=${order.services.platform}&service=${order.service_id}#commander`
                              : "/#commander"
                          }
                          className="inline-flex h-8 items-center gap-1 rounded-full border border-violet-200 bg-white px-3 text-xs font-semibold text-violet-700 transition-colors hover:border-violet-400 hover:bg-violet-50"
                        >
                          <Plus className="size-3.5" />
                          Recommander
                        </Link>
                        {canRefill && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="gap-1.5"
                            onClick={() => handleRequestRefill(order.id)}
                            disabled={refillLoadingId === order.id}
                          >
                            {refillLoadingId === order.id ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                              <RefreshCw className="size-3.5" />
                            )}
                            Recharger (Refill)
                          </Button>
                        )}
                      </div>
                      {order.refill_status !== "none" && (
                        <Badge variant="secondary">
                          Refill : {order.refill_status}
                        </Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      )}

      {/* Contenu Onglet Transactions */}
      {tab === "transactions" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Historique du portefeuille</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {transactions.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Aucune transaction enregistrée pour le moment.
              </p>
            ) : (
              transactions.map((tx) => {
                const isCredit =
                  tx.type === "deposit" ||
                  tx.type === "refund" ||
                  tx.type === "referral_commission";
                return (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between rounded-lg border border-border/60 p-3 text-sm"
                  >
                    <div>
                      <p className="font-medium capitalize">
                        {tx.type.replace("_", " ")}
                        {tx.payment_method ? ` (${tx.payment_method})` : ""}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatRelativeDate(tx.created_at)} • Statut : {tx.status}
                      </p>
                    </div>
                    <span
                      className={`font-bold ${
                        isCredit ? "text-emerald-600" : "text-foreground"
                      }`}
                    >
                      {isCredit ? "+" : "-"}
                      {formatMoney(
                        Number(tx.amount),
                        tx.currency === "USD" ? "USD" : "XOF"
                      )}
                    </span>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      )}

      {/* Contenu Onglet Affiliation */}
      {tab === "affiliate" && (
        <Card>
          <CardHeader>
            <CardTitle>Programme d&apos;Affiliation IziBooster</CardTitle>
            <CardDescription>
              Recevez automatiquement 7% sur chaque recharge effectuée par vos
              filleuls.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input readOnly value={referralUrl} className="font-mono text-xs" />
              <Button onClick={handleCopyReferral} className="shrink-0 gap-2">
                {copiedRef ? (
                  <Check className="size-4" />
                ) : (
                  <Copy className="size-4" />
                )}
                Copier le lien
              </Button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-border p-4">
                <p className="text-xs text-muted-foreground">Filleuls inscrits</p>
                <p className="mt-1 text-2xl font-bold">{referralCount}</p>
              </div>
              <div className="rounded-xl border border-border p-4">
                <p className="text-xs text-muted-foreground">Commissions versées</p>
                <p className="mt-1 text-2xl font-bold text-emerald-600">
                  {formatMoney(totalCommissions, "XOF")}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Contenu Onglet Support */}
      {tab === "support" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Ouvrir un ticket de support</CardTitle>
              <CardDescription>
                Un souci sur une commande ? Indiquez la référence concernée.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateTicket} className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="ticket-subject">Sujet</Label>
                  <Input
                    id="ticket-subject"
                    required
                    value={ticketSubject}
                    onChange={(e) => setTicketSubject(e.target.value)}
                    placeholder="Ex: Commande lente / Demande de Refill"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ticket-orders">ID(s) de commande (optionnel)</Label>
                  <Input
                    id="ticket-orders"
                    value={ticketOrderIds}
                    onChange={(e) => setTicketOrderIds(e.target.value)}
                    placeholder="Ex: a1b2c3d4"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ticket-msg">Message</Label>
                  <Textarea
                    id="ticket-msg"
                    required
                    value={ticketMessage}
                    onChange={(e) => setTicketMessage(e.target.value)}
                    placeholder="Décrivez votre demande..."
                  />
                </div>
                {ticketFeedback && (
                  <p className="text-xs font-medium text-primary">
                    {ticketFeedback}
                  </p>
                )}
                <Button type="submit" disabled={ticketSubmitting}>
                  {ticketSubmitting && (
                    <Loader2 className="mr-2 size-4 animate-spin" />
                  )}
                  Envoyer le ticket
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Vos tickets récents</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {tickets.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Aucun ticket ouvert pour le moment.
                </p>
              ) : (
                tickets.map((t) => (
                  <div
                    key={t.id}
                    className="space-y-1 rounded-lg border border-border p-3 text-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{t.subject}</span>
                      <Badge variant="outline">{t.status}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{t.message}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <RechargeModal
        open={rechargeOpen}
        onOpenChange={setRechargeOpen}
        defaultAmount={initialRechargeAmount}
      />

      <SignOutConfirmDialog
        open={signOutConfirmOpen}
        onOpenChange={setSignOutConfirmOpen}
        onConfirm={handleSignOut}
        loading={signingOut}
      />
    </div>
  );
}
