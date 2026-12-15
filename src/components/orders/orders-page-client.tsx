"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  List,
  Loader2,
  Plus,
  RefreshCw,
  Search,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  formatMoney,
  formatRelativeDate,
  formatServiceTitle,
} from "@/lib/format";
import type { Database, OrderStatus } from "@/types/database";

export type OrderWithService = Database["public"]["Tables"]["orders"]["Row"] & {
  services?: {
    name: string;
    platform: string;
    category: string;
    refill_available: boolean;
  } | null;
};

interface OrdersPageClientProps {
  initialOrders: OrderWithService[];
}

const STATUS_TABS: Array<{ id: "all" | OrderStatus; label: string }> = [
  { id: "all", label: "Tout" },
  { id: "pending", label: "En attente" },
  { id: "in_progress", label: "En cours" },
  { id: "processing", label: "En traitement" },
  { id: "completed", label: "Terminée" },
  { id: "partial", label: "Partielle" },
  { id: "canceled", label: "Annulée" },
];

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
    className: "bg-destructive/15 text-destructive dark:text-red-400",
  },
};

export function OrdersPageClient({ initialOrders }: OrdersPageClientProps) {
  const router = useRouter();
  const [refreshedOrders, setRefreshedOrders] = React.useState<
    OrderWithService[] | null
  >(null);
  const [query, setQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"all" | OrderStatus>(
    "all"
  );
  const [refreshing, setRefreshing] = React.useState(false);
  const [refillLoadingId, setRefillLoadingId] = React.useState<string | null>(
    null
  );
  const [feedback, setFeedback] = React.useState<string | null>(null);

  const orders = refreshedOrders ?? initialOrders;

  async function handleRefresh() {
    setRefreshing(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/orders", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { orders?: OrderWithService[] };
        if (Array.isArray(data.orders)) {
          setRefreshedOrders(data.orders);
        }
      }
      router.refresh();
    } catch {
      setFeedback("Impossible d'actualiser la liste pour le moment.");
    } finally {
      setRefreshing(false);
    }
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }

  async function handleRequestRefill(orderId: string) {
    setRefillLoadingId(orderId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/orders/${orderId}/refill`, {
        method: "POST",
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setFeedback(data.error || "Impossible de demander le refill.");
        return;
      }
      setFeedback(data.message || "Demande de refill envoyée.");
      await handleRefresh();
    } catch {
      setFeedback("Erreur réseau.");
    } finally {
      setRefillLoadingId(null);
    }
  }

  const normalizedQuery = query.trim().toLowerCase();

  const filteredOrders = React.useMemo(() => {
    return orders.filter((order) => {
      if (statusFilter !== "all" && order.status !== statusFilter) {
        return false;
      }
      if (!normalizedQuery) return true;

      const haystack = [
        order.id,
        order.external_order_id ?? "",
        order.target_url,
        order.services?.name ?? "",
        order.services?.platform ?? "",
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(normalizedQuery);
    });
  }, [orders, statusFilter, normalizedQuery]);

  const hasFiltersApplied =
    statusFilter !== "all" || normalizedQuery.length > 0;

  return (
    <div className="space-y-4">
      {/* En-tête : titre + bouton actualiser */}
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-[#120d26] dark:text-white sm:text-3xl">
          Mes commandes
        </h1>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing}
          aria-label="Actualiser les commandes"
          title="Actualiser"
          className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-violet-200 bg-white text-[#120d26] shadow-xs transition-colors hover:border-violet-400 hover:bg-violet-50 disabled:opacity-60 dark:border-violet-800/60 dark:bg-card dark:text-white dark:hover:bg-[#221b38]"
        >
          <RefreshCw
            className={`size-4.5 ${
              refreshing ? "animate-spin text-violet-600 dark:text-violet-400" : ""
            }`}
          />
        </button>
      </div>

      {/* Barre de recherche */}
      <form onSubmit={handleSearchSubmit} className="flex items-center gap-2.5">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#625b7a] dark:text-[#a59dc2]" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Numéro de commande ou lien..."
            className="h-11 rounded-xl border-violet-200 bg-white pl-10 text-sm text-[#120d26] placeholder:text-[#8c85a3] dark:border-violet-800/60 dark:bg-card dark:text-white dark:placeholder:text-[#a59dc2]"
          />
        </div>
        <button
          type="submit"
          className="h-11 shrink-0 cursor-pointer rounded-xl bg-[#625b7a] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#4b4466] dark:bg-violet-600 dark:hover:bg-violet-500"
        >
          Rechercher
        </button>
      </form>

      {/* Filtres de statut horizontaux */}
      <div
        role="tablist"
        aria-label="Filtrer par statut"
        className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {STATUS_TABS.map((tab) => {
          const active = statusFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setStatusFilter(tab.id)}
              className={`shrink-0 cursor-pointer whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? "bg-[#120d26] text-white dark:bg-violet-600 dark:text-white"
                  : "border border-violet-200 bg-white text-[#120d26] hover:border-violet-400 hover:bg-violet-50/50 dark:border-violet-800/60 dark:bg-card dark:text-white dark:hover:bg-[#221b38]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {feedback && (
        <div className="rounded-xl border border-violet-200 bg-violet-50 px-3.5 py-2.5 text-xs text-violet-900 dark:border-violet-800/60 dark:bg-violet-950/60 dark:text-violet-100">
          {feedback}
        </div>
      )}

      {/* Liste des commandes ou état vide */}
      {filteredOrders.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
          <List className="size-7 text-[#625b7a] dark:text-[#b8b0d4]" strokeWidth={1.8} />
          <p className="mt-4 text-base font-bold text-[#120d26] dark:text-white">
            {orders.length === 0
              ? "Pas encore de commande"
              : "Aucune commande trouvée"}
          </p>
          <p className="mt-1.5 max-w-xs text-sm text-[#625b7a] dark:text-[#b8b0d4]">
            {orders.length === 0
              ? "Vos commandes s'afficheront ici, avec leur progression."
              : "Aucune commande ne correspond à ce filtre ou à cette recherche."}
          </p>
          {hasFiltersApplied && orders.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                setStatusFilter("all");
                setQuery("");
              }}
              className="mt-5 inline-flex cursor-pointer items-center justify-center rounded-xl border border-violet-200 bg-white px-5 py-2.5 text-sm font-semibold text-[#120d26] transition-colors hover:border-violet-400 hover:bg-violet-50 dark:border-violet-800/60 dark:bg-card dark:text-white dark:hover:bg-[#221b38]"
            >
              Voir tout
            </button>
          ) : (
            <Link
              href="/"
              className="btn-shimmer mt-5 inline-flex items-center justify-center rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-sm shadow-violet-600/25 transition-all hover:bg-violet-700"
            >
              Passer une commande
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-3 pt-1">
          {filteredOrders.map((order) => {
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
                        #{order.id.slice(0, 8)} •{" "}
                        {formatRelativeDate(order.created_at)}
                      </span>
                    </div>
                    <p className="font-semibold text-[#120d26] dark:text-white">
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
                    <span className="text-base font-bold text-[#120d26] dark:text-white">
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
                        className="inline-flex h-8 items-center gap-1 rounded-full border border-violet-200 bg-white px-3 text-xs font-semibold text-violet-700 transition-colors hover:border-violet-400 hover:bg-violet-50 dark:border-violet-700/60 dark:bg-[#221b38] dark:text-violet-200 dark:hover:bg-[#2d2447]"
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
                          Refill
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
          })}
        </div>
      )}
    </div>
  );
}
