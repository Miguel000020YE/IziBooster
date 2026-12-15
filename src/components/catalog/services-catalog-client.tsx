"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Clock, RefreshCw, Search } from "lucide-react";
import { PlatformIcon } from "@/components/icons/platform-icon";
import { useAppPreferences } from "@/components/providers/app-preferences";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { PublicService } from "@/lib/catalog/fallback-services";
import { SMM_PLATFORMS } from "@/lib/constants/platforms";
import { formatMoney, formatServiceTitle } from "@/lib/format";
import type { SmmPlatform } from "@/types/database";

export function ServicesCatalogClient({
  services,
}: {
  services: PublicService[];
}) {
  const { currency, locale } = useAppPreferences();
  const isEn = locale === "en";

  const [query, setQuery] = React.useState("");
  const [platformFilter, setPlatformFilter] = React.useState<
    SmmPlatform | "all"
  >("all");

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return services.filter((svc) => {
      if (platformFilter !== "all" && svc.platform !== platformFilter) {
        return false;
      }
      if (!q) return true;
      return (
        svc.name.toLowerCase().includes(q) ||
        svc.category.toLowerCase().includes(q) ||
        (svc.description ?? "").toLowerCase().includes(q)
      );
    });
  }, [services, platformFilter, query]);

  return (
    <div className="space-y-6">
      {/* Barre de recherche et filtres */}
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 shadow-xs">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isEn
                ? "Search a service (e.g. TikTok views, Instagram followers...)"
                : "Rechercher un service (ex: TikTok vues, Instagram followers...)"
            }
            className="h-10 pl-9"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setPlatformFilter("all")}
            className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all ${
              platformFilter === "all"
                ? "border-violet-600 bg-violet-600 text-white shadow-xs"
                : "border-violet-200 bg-white text-[#4b4466] hover:border-violet-400 hover:bg-violet-50 hover:text-violet-800 dark:border-violet-800/60 dark:bg-card dark:text-[#d8d1f0] dark:hover:bg-[#221b38]"
            }`}
          >
            {isEn ? "All platforms" : "Toutes"} ({services.length})
          </button>
          {SMM_PLATFORMS.map((p) => {
            const count = services.filter((s) => s.platform === p.id).length;
            const active = platformFilter === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setPlatformFilter(p.id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? "border-violet-600 bg-violet-600 text-white shadow-xs"
                    : "border-violet-200 bg-white text-[#4b4466] hover:border-violet-400 hover:bg-violet-50 hover:text-violet-800 dark:border-violet-800/60 dark:bg-card dark:text-[#d8d1f0] dark:hover:bg-[#221b38]"
                }`}
              >
                <PlatformIcon platform={p.id} className="size-3.5" />
                {p.label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Liste des services */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            {isEn
              ? "No service matches your search."
              : "Aucun service ne correspond à votre recherche."}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {filtered.map((svc) => {
            const rate =
              currency === "USD"
                ? Number(svc.sale_rate_usd)
                : Number(svc.sale_rate_xof);
            return (
              <Card
                key={svc.id}
                className="card-3d-hover"
              >
                <CardContent className="flex flex-col gap-4 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary" className="gap-1 uppercase">
                        <PlatformIcon platform={svc.platform} className="size-3" />
                        {svc.platform}
                      </Badge>
                      <Badge variant="outline">{svc.category}</Badge>
                      {svc.refill_available && (
                        <Badge
                          variant="secondary"
                          className="gap-1 text-emerald-700 dark:text-emerald-300"
                        >
                          <RefreshCw className="size-3" />
                          Refill
                        </Badge>
                      )}
                      {svc.average_speed && (
                        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                          <Clock className="size-3" />
                          {svc.average_speed}
                        </span>
                      )}
                    </div>
                    <h2 className="font-semibold">{formatServiceTitle(svc.name)}</h2>
                    {svc.description && (
                      <p className="text-xs text-muted-foreground">
                        {svc.description}
                      </p>
                    )}
                    <p className="text-[11px] text-muted-foreground">
                      Min : {svc.min_quantity.toLocaleString("fr-FR")} • Max :{" "}
                      {svc.max_quantity.toLocaleString("fr-FR")}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                    <div className="text-right">
                      <p className="text-lg font-bold text-primary">
                        {formatMoney(rate, currency)}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {isEn ? "per 1,000" : "pour 1 000"}
                      </p>
                    </div>
                    <Link
                      href={`/?platform=${svc.platform}&service=${svc.id}#commander`}
                      className="btn-shimmer inline-flex h-9 items-center gap-1.5 rounded-full bg-violet-600 px-4 text-xs font-semibold text-white shadow-sm shadow-violet-600/25 transition-all hover:bg-violet-700"
                    >
                      {isEn ? "Order" : "Commander"}
                      <ArrowRight className="size-3.5" />
                    </Link>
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
