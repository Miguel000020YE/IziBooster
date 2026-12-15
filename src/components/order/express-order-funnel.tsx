"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardPaste,
  Clock,
  Eye,
  Heart,
  Info,
  Loader2,
  MessageSquare,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { ExpressAuthModal } from "@/components/auth/express-auth-modal";
import { PlatformIcon } from "@/components/icons/platform-icon";
import { useAppPreferences } from "@/components/providers/app-preferences";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RechargeModal } from "@/components/wallet/recharge-modal";
import type { PublicService } from "@/lib/catalog/fallback-services";
import { SMM_PLATFORMS } from "@/lib/constants/platforms";
import {
  computeOrderPrice,
  formatMoney,
  formatServiceTitle,
} from "@/lib/format";
import type { SmmPlatform } from "@/types/database";

const PENDING_ORDER_STORAGE_KEY = "izibooster_pending_order";

const PLATFORM_TILE_STYLE: Record<SmmPlatform, string> = {
  tiktok: "bg-zinc-950 text-white",
  instagram: "bg-gradient-to-tr from-amber-500 via-pink-500 to-purple-600 text-white",
  facebook: "bg-blue-600 text-white",
  telegram: "bg-sky-500 text-white",
  youtube: "bg-red-600 text-white",
  whatsapp: "bg-emerald-500 text-white",
  x: "bg-neutral-900 text-white",
};

const CATEGORY_LABEL_FR: Record<string, string> = {
  Followers: "Abonnés",
  Subscribers: "Abonnés",
  Members: "Membres",
  Likes: "J'aime",
  Views: "Vues",
  Comments: "Commentaires",
  Shares: "Partages",
  Saves: "Sauvegardes",
};

function getCategoryIcon(category: string) {
  const lower = category.toLowerCase();
  if (lower.includes("like") || lower.includes("aime")) return Heart;
  if (lower.includes("view") || lower.includes("vue")) return Eye;
  if (lower.includes("comment")) return MessageSquare;
  if (
    lower.includes("follow") ||
    lower.includes("sub") ||
    lower.includes("mem") ||
    lower.includes("abonn")
  ) {
    return Users;
  }
  return Sparkles;
}

function getCategoryLabel(category: string, isEn: boolean): string {
  if (isEn) return category;
  return CATEGORY_LABEL_FR[category] ?? category;
}

interface PendingOrderDraft {
  platform: SmmPlatform;
  category: string;
  serviceId: string;
  targetUrl: string;
  quantity: number;
}

interface ExpressOrderFunnelProps {
  services: PublicService[];
  initialPlatform?: SmmPlatform;
  initialServiceId?: string;
  isAuthenticated?: boolean;
  walletBalanceXof?: number;
  walletBalanceUsd?: number;
}

export function ExpressOrderFunnel({
  services,
  initialPlatform = "tiktok",
  initialServiceId,
  isAuthenticated = false,
  walletBalanceXof = 0,
  walletBalanceUsd = 0,
}: ExpressOrderFunnelProps) {
  const router = useRouter();
  const { currency, locale } = useAppPreferences();
  const isEn = locale === "en";

  const preselectedService = React.useMemo(
    () =>
      initialServiceId
        ? services.find((s) => s.id === initialServiceId) ?? null
        : null,
    [services, initialServiceId]
  );

  const [step, setStep] = React.useState<1 | 2 | 3 | 4>(
    preselectedService ? 3 : 1
  );
  const [step2Sub, setStep2Sub] = React.useState<"category" | "option">(
    preselectedService ? "option" : "category"
  );

  const [selectedPlatform, setSelectedPlatform] = React.useState<SmmPlatform>(
    preselectedService?.platform ?? initialPlatform
  );
  const [selectedCategory, setSelectedCategory] = React.useState<string>(
    preselectedService?.category ?? ""
  );
  const [selectedServiceId, setSelectedServiceId] = React.useState<string>(
    preselectedService?.id ?? ""
  );
  const [targetUrl, setTargetUrl] = React.useState<string>("");
  const [quantity, setQuantity] = React.useState<number>(
    preselectedService
      ? Math.max(preselectedService.min_quantity, 100)
      : 100
  );

  const [authedOverride, setAuthedOverride] = React.useState<boolean | null>(null);
  const [liveBalanceOverride, setLiveBalanceOverride] = React.useState<{
    xof: number;
    usd: number;
  } | null>(null);

  const authed = authedOverride ?? isAuthenticated;
  const liveBalance = liveBalanceOverride ?? {
    xof: walletBalanceXof,
    usd: walletBalanceUsd,
  };

  const [authModalOpen, setAuthModalOpen] = React.useState(false);
  const [rechargeModalOpen, setRechargeModalOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [completedOrderId, setCompletedOrderId] = React.useState<string | null>(
    null
  );
  const [stepError, setStepError] = React.useState<string | null>(null);

  const platformServices = React.useMemo(
    () => services.filter((s) => s.platform === selectedPlatform),
    [services, selectedPlatform]
  );

  const categoryGroups = React.useMemo(() => {
    const map = new Map<string, PublicService[]>();
    for (const svc of platformServices) {
      const cat = svc.category || "Services";
      const list = map.get(cat) ?? [];
      list.push(svc);
      map.set(cat, list);
    }
    return Array.from(map.entries()).map(([category, items]) => {
      const minRateXof = Math.min(...items.map((i) => Number(i.sale_rate_xof)));
      const minRateUsd = Math.min(...items.map((i) => Number(i.sale_rate_usd)));
      return {
        category,
        items,
        minRateXof,
        minRateUsd,
      };
    });
  }, [platformServices]);

  const optionServices = React.useMemo(() => {
    if (!selectedCategory) return platformServices;
    const matched = platformServices.filter(
      (s) => s.category === selectedCategory
    );
    return matched.length > 0 ? matched : platformServices;
  }, [platformServices, selectedCategory]);

  const selectedService = React.useMemo(() => {
    return (
      optionServices.find((s) => s.id === selectedServiceId) ??
      optionServices[0] ??
      platformServices[0] ??
      services[0]
    );
  }, [optionServices, selectedServiceId, platformServices, services]);

  const activePlatformMeta = SMM_PLATFORMS.find(
    (p) => p.id === selectedPlatform
  );

  const minQ = selectedService?.min_quantity ?? 50;
  const maxQ = selectedService?.max_quantity ?? 100000;

  const presetQuantities = React.useMemo(() => {
    const base =
      minQ <= 100
        ? [100, 500, 1000, 2500]
        : [minQ, Math.max(minQ * 2, 1000), 2500, 5000];
    return Array.from(
      new Set(
        base
          .map((q) => Math.min(maxQ, Math.max(minQ, q)))
          .sort((a, b) => a - b)
      )
    ).slice(0, 4);
  }, [minQ, maxQ]);

  const ratePerThousand = selectedService
    ? currency === "USD"
      ? Number(selectedService.sale_rate_usd)
      : Number(selectedService.sale_rate_xof)
    : 0;

  const estimatedPrice = computeOrderPrice(quantity, ratePerThousand, currency);
  const currentWalletBalance =
    currency === "USD" ? liveBalance.usd : liveBalance.xof;
  const missingAmount = Math.max(0, estimatedPrice - currentWalletBalance);
  const hasEnoughBalance = authed && currentWalletBalance >= estimatedPrice;

  const linkValidation = React.useMemo(() => {
    const trimmed = targetUrl.trim();
    if (!trimmed) return { touched: false, valid: false };
    if (!selectedService?.link_regex) {
      return {
        touched: true,
        valid: /^https?:\/\/.+\..+/i.test(trimmed),
      };
    }
    try {
      const regex = new RegExp(selectedService.link_regex, "i");
      return { touched: true, valid: regex.test(trimmed) };
    } catch {
      return { touched: true, valid: /^https?:\/\/.+/i.test(trimmed) };
    }
  }, [targetUrl, selectedService]);

  const fetchLatestBalance = React.useCallback(async () => {
    try {
      const res = await fetch("/api/wallet/balance", { cache: "no-store" });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        balanceXof?: number;
        balanceUsd?: number;
      };
      const updated = {
        xof: Number(data.balanceXof ?? 0),
        usd: Number(data.balanceUsd ?? 0),
      };
      setLiveBalanceOverride(updated);
      setAuthedOverride(true);
      return updated;
    } catch {
      return null;
    }
  }, []);

  function handleSelectPlatform(platform: SmmPlatform) {
    setSelectedPlatform(platform);
    setSelectedCategory("");
    setSelectedServiceId("");
    setStepError(null);
    setCompletedOrderId(null);
    setStep2Sub("category");
    setStep(2);
  }

  function handleSelectCategory(category: string, items: PublicService[]) {
    setSelectedCategory(category);
    const first = items[0];
    if (first) {
      setSelectedServiceId(first.id);
      setQuantity(Math.min(first.max_quantity, Math.max(first.min_quantity, 100)));
    }
    setStepError(null);
    setStep2Sub("option");
  }

  function handleSelectOption(svc: PublicService) {
    setSelectedServiceId(svc.id);
    setSelectedCategory(svc.category);
    setQuantity((prev) =>
      Math.min(svc.max_quantity, Math.max(svc.min_quantity, prev))
    );
    setStepError(null);
    setStep(3);
  }

  function handleGoBack() {
    setStepError(null);
    if (step === 4 && !completedOrderId) {
      setStep(3);
      return;
    }
    if (step === 3) {
      setStep(2);
      setStep2Sub("option");
      return;
    }
    if (step === 2 && step2Sub === "option") {
      setStep2Sub("category");
      return;
    }
    if (step === 2 && step2Sub === "category") {
      setStep(1);
    }
  }

  function persistDraft() {
    if (!selectedService) return;
    const draft: PendingOrderDraft = {
      platform: selectedPlatform,
      category: selectedCategory || selectedService.category,
      serviceId: selectedService.id,
      targetUrl: targetUrl.trim(),
      quantity,
    };
    try {
      sessionStorage.setItem(PENDING_ORDER_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // ignore
    }
  }

  async function handlePasteClipboard() {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setTargetUrl(text.trim());
        setStepError(null);
      }
    } catch {
      setStepError(
        "Accès au presse-papiers refusé. Collez votre lien manuellement (Ctrl+V)."
      );
    }
  }

  async function handleContinueToStep4() {
    setStepError(null);
    if (!selectedService) return;

    if (!linkValidation.valid) {
      setStepError(
        isEn
          ? `Please enter a valid ${activePlatformMeta?.label ?? ""} link.`
          : `Veuillez saisir un lien ${activePlatformMeta?.label ?? ""} valide.`
      );
      return;
    }

    if (quantity < minQ || quantity > maxQ) {
      setStepError(
        `La quantité doit être comprise entre ${minQ.toLocaleString("fr-FR")} et ${maxQ.toLocaleString("fr-FR")}.`
      );
      return;
    }

    persistDraft();

    if (!authed) {
      setAuthModalOpen(true);
      return;
    }

    const latest = await fetchLatestBalance();
    const effectiveBalance = latest
      ? currency === "USD"
        ? latest.usd
        : latest.xof
      : currentWalletBalance;

    if (effectiveBalance < estimatedPrice) {
      setStepError(
        `Solde insuffisant (${formatMoney(effectiveBalance, currency)}). Rechargez votre compte pour passer à l'étape 4.`
      );
      setRechargeModalOpen(true);
      return;
    }

    setStep(4);
  }

  async function handleConfirmOrder() {
    if (!selectedService) return;
    setSubmitting(true);
    setStepError(null);

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: selectedService.id,
          targetUrl: targetUrl.trim(),
          quantity,
          currency,
        }),
      });

      const data = (await response.json()) as {
        ok?: boolean;
        orderId?: string;
        error?: string;
        code?: string;
      };

      if (response.status === 401) {
        setAuthedOverride(false);
        setAuthModalOpen(true);
        return;
      }

      if (response.status === 402 || data.code === "insufficient_balance") {
        setStep(3);
        setStepError(
          data.error ||
            "Votre compte doit être rechargé pour passer à l'étape 4."
        );
        setRechargeModalOpen(true);
        return;
      }

      if (!response.ok || !data.ok || !data.orderId) {
        setStepError(data.error || "Impossible de confirmer la commande.");
        return;
      }

      try {
        sessionStorage.removeItem(PENDING_ORDER_STORAGE_KEY);
      } catch {
        // ignore
      }

      setCompletedOrderId(data.orderId);
      void fetchLatestBalance();
      router.refresh();
    } catch {
      setStepError("Erreur réseau lors de l'envoi de la commande.");
    } finally {
      setSubmitting(false);
    }
  }

  const handleResetWizard = React.useCallback(() => {
    try {
      sessionStorage.removeItem(PENDING_ORDER_STORAGE_KEY);
    } catch {
      // ignore
    }
    setCompletedOrderId(null);
    setStepError(null);
    setAuthModalOpen(false);
    setRechargeModalOpen(false);
    setTargetUrl("");
    setSelectedPlatform("tiktok");
    setSelectedCategory("");
    setSelectedServiceId("");
    setQuantity(100);
    setStep2Sub("category");
    setStep(1);
  }, []);

  React.useEffect(() => {
    const onReset = () => {
      handleResetWizard();
    };
    window.addEventListener("izibooster:reset-funnel", onReset);
    return () => {
      window.removeEventListener("izibooster:reset-funnel", onReset);
    };
  }, [handleResetWizard]);

  const showBackArrow =
    (step === 2 || step === 3 || (step === 4 && !completedOrderId));

  const categoryTitle = getCategoryLabel(
    selectedCategory || selectedService?.category || "Services",
    isEn
  );

  const recommendedRecharge = Math.max(
    currency === "USD" ? 1 : 500,
    Math.ceil(missingAmount > 0 ? missingAmount : estimatedPrice)
  );

  return (
    <div id="commander" className="scroll-mt-20 space-y-4 sm:space-y-5">
      {/* Barre supérieure libre : retour + Étape X sur 4 + 4 segments de progression + Solde */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {showBackArrow && (
              <button
                type="button"
                onClick={handleGoBack}
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-violet-200 bg-white text-[#120d26] transition-colors hover:border-violet-400 hover:bg-violet-50 dark:border-violet-800/60 dark:bg-card dark:text-white dark:hover:bg-[#221b38]"
                aria-label="Étape précédente"
              >
                <ChevronLeft className="size-4" />
              </button>
            )}
            <span className="text-xs font-semibold text-[#5b5478] dark:text-muted-foreground sm:text-[13px]">
              {isEn ? `Step ${step} of 4` : `Étape ${step} sur 4`}
            </span>
          </div>

          {authed && (
            <button
              type="button"
              onClick={() => setRechargeModalOpen(true)}
              className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-violet-300 bg-violet-50/90 pl-3 pr-1.5 text-[13px] font-bold text-[#120d26] shadow-sm shadow-violet-600/12 transition-all hover:border-violet-400 hover:bg-violet-100/80 active:scale-[0.98] dark:border-violet-700/70 dark:bg-violet-950/60 dark:text-white dark:hover:bg-violet-900/70"
            >
              <Wallet className="size-4 shrink-0 text-violet-600 dark:text-violet-300" />
              <span className="tabular-nums">
                {formatMoney(currentWalletBalance, currency)}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-violet-600 px-2.5 py-1 text-[11px] font-bold text-white shadow-xs">
                <Plus className="size-3" strokeWidth={2.5} />
                {isEn ? "Top up" : "Recharger"}
              </span>
            </button>
          )}
        </div>

        {/* 4 segments de progression */}
        <div className="grid grid-cols-4 gap-2">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className={`h-1.5 rounded-full transition-colors duration-200 ${
                idx <= step
                  ? "bg-violet-600 dark:bg-violet-500"
                  : "bg-violet-200/70 dark:bg-violet-900/50"
              }`}
            />
          ))}
        </div>
      </div>

      <div>
        {/* ÉTAPE 1 : Choix du réseau social (cartes libres sur le fond) */}
        {step === 1 && (
          <div className="space-y-3.5 sm:space-y-4">
            <h2 className="text-[22px] font-extrabold leading-tight tracking-tight text-[#120d26] dark:text-white sm:text-2xl">
              {isEn
                ? "What do you want to grow?"
                : "Que voulez-vous faire grandir ?"}
            </h2>

            <div className="grid grid-cols-3 gap-2.5 sm:gap-3 lg:grid-cols-6">
              {SMM_PLATFORMS.map((platform) => {
                const count = services.filter(
                  (s) => s.platform === platform.id
                ).length;
                if (count === 0) return null;

                return (
                  <button
                    key={platform.id}
                    type="button"
                    onClick={() => handleSelectPlatform(platform.id)}
                    className="group flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[14px] border border-violet-200/80 bg-white px-2 py-3.5 text-center shadow-[0_2px_10px_-4px_rgba(124,58,237,0.12)] transition-all hover:-translate-y-0.5 hover:border-violet-500 hover:bg-violet-50/40 hover:shadow-md hover:shadow-violet-500/10 sm:px-3 sm:py-4"
                  >
                    <span
                      className={`flex size-10 items-center justify-center rounded-[11px] shadow-xs transition-transform duration-150 group-hover:scale-105 sm:size-11 sm:rounded-[12px] ${
                        PLATFORM_TILE_STYLE[platform.id]
                      }`}
                    >
                      <PlatformIcon platform={platform.id} className="size-5" />
                    </span>
                    <span className="text-xs font-bold text-[#120d26] sm:text-sm">
                      {platform.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ÉTAPE 2a : Choix du besoin / catégorie */}
        {step === 2 && step2Sub === "category" && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span
                className={`flex size-10 items-center justify-center rounded-[10px] ${
                  PLATFORM_TILE_STYLE[selectedPlatform]
                }`}
              >
                <PlatformIcon platform={selectedPlatform} className="size-5" />
              </span>
              <h2 className="text-xl font-extrabold tracking-tight text-[#120d26] dark:text-white sm:text-2xl">
                {isEn
                  ? `What do you need on ${activePlatformMeta?.label}?`
                  : `De quoi avez-vous besoin sur ${activePlatformMeta?.label} ?`}
              </h2>
            </div>

            <div className="divide-y divide-violet-100 overflow-hidden rounded-[14px] border border-violet-200 bg-white shadow-xs dark:divide-white/10 dark:border-violet-800/50 dark:bg-card">
              {categoryGroups.map((group) => {
                const Icon = getCategoryIcon(group.category);
                const minRate =
                  currency === "USD" ? group.minRateUsd : group.minRateXof;
                return (
                  <button
                    key={group.category}
                    type="button"
                    onClick={() =>
                      handleSelectCategory(group.category, group.items)
                    }
                    className="flex w-full cursor-pointer items-center justify-between gap-4 px-4 py-4 text-left transition-colors hover:bg-violet-50/60 dark:hover:bg-white/5 sm:px-5"
                  >
                    <div className="flex items-center gap-3.5">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-violet-50 text-violet-600 ring-1 ring-violet-200/70 dark:bg-violet-950/60 dark:text-violet-300 dark:ring-violet-700/50">
                        <Icon className="size-5" />
                      </span>
                      <div>
                        <p className="text-sm font-bold text-[#120d26] dark:text-white sm:text-base">
                          {getCategoryLabel(group.category, isEn)}
                        </p>
                        <p className="text-xs text-[#625b7a] dark:text-[#b8b0d4]">
                          {formatMoney(minRate, currency)}{" "}
                          {isEn ? "per 1,000" : "pour 1 000"}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="size-4 shrink-0 text-[#625b7a] dark:text-[#b8b0d4]" />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ÉTAPE 2b : Choix de la qualité / option */}
        {step === 2 && step2Sub === "option" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 rounded-[14px] border border-violet-200 bg-white px-4 py-3 shadow-xs dark:border-violet-800/50 dark:bg-card">
              <div className="flex items-center gap-3">
                <span
                  className={`flex size-9 items-center justify-center rounded-[10px] ${
                    PLATFORM_TILE_STYLE[selectedPlatform]
                  }`}
                >
                  <PlatformIcon platform={selectedPlatform} className="size-4.5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-[#120d26] dark:text-white">
                    {activePlatformMeta?.label} • {categoryTitle}
                  </p>
                  <p className="text-xs text-[#625b7a] dark:text-[#b8b0d4]">
                    {optionServices.length}{" "}
                    {optionServices.length > 1 ? "options" : "option"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStep2Sub("category")}
                className="cursor-pointer text-xs font-bold text-violet-700 hover:underline dark:text-violet-300"
              >
                {isEn ? "Change" : "Changer"}
              </button>
            </div>

            <h2 className="text-xl font-extrabold tracking-tight text-[#120d26] dark:text-white sm:text-2xl">
              {isEn ? "Choose an option" : "Choisissez une option"}
            </h2>

            <div className="space-y-3">
              {optionServices.map((svc) => {
                const svcRate =
                  currency === "USD"
                    ? Number(svc.sale_rate_usd)
                    : Number(svc.sale_rate_xof);
                return (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={() => handleSelectOption(svc)}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 rounded-[14px] border border-violet-200 bg-white px-4 py-4 text-left shadow-xs transition-all hover:border-violet-500 hover:bg-violet-50/40 dark:border-violet-800/50 dark:bg-card dark:hover:border-violet-500 dark:hover:bg-[#221b38] sm:px-5"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-[#120d26] dark:text-white sm:text-base">
                          {formatServiceTitle(svc.name)}
                        </p>
                        {svc.refill_available && (
                          <Badge className="rounded-full border border-emerald-200 bg-emerald-50 text-[10px] text-emerald-700 dark:border-emerald-700/60 dark:bg-emerald-950/60 dark:text-emerald-300">
                            <RefreshCw className="mr-1 size-2.5" />
                            Refill
                          </Badge>
                        )}
                      </div>
                      <p className="flex items-center gap-1.5 text-xs text-[#625b7a] dark:text-[#b8b0d4]">
                        <Clock className="size-3.5 text-violet-600 dark:text-violet-400" />
                        {isEn
                          ? `Average delivery time: ${svc.average_speed || "Fast"}`
                          : `Temps moyen de réalisation : ${svc.average_speed || "Rapide"}`}
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="text-base font-extrabold text-[#120d26] dark:text-white">
                        {formatMoney(svcRate, currency)}
                      </p>
                      <p className="text-[11px] text-[#625b7a] dark:text-[#b8b0d4]">
                        {isEn ? "per 1,000" : "pour 1 000"}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ÉTAPE 3 : Quantité, Lien & Vérification du solde */}
        {step === 3 && selectedService && (
          <div className="space-y-4 rounded-[14px] border border-violet-200 bg-white p-4 shadow-xs dark:border-violet-800/50 dark:bg-card sm:p-5">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-violet-200 bg-[#faf8ff] px-4 py-3 dark:border-violet-800/50 dark:bg-background">
              <div className="flex items-center gap-3">
                <span
                  className={`flex size-9 items-center justify-center rounded-[10px] ${
                    PLATFORM_TILE_STYLE[selectedPlatform]
                  }`}
                >
                  <PlatformIcon platform={selectedPlatform} className="size-4.5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-[#120d26] dark:text-white">
                    {activePlatformMeta?.label} • {categoryTitle}
                  </p>
                  <p className="text-xs text-[#625b7a] dark:text-[#b8b0d4]">
                    {formatServiceTitle(selectedService.name)} •{" "}
                    {selectedService.average_speed || "Rapide"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setStep(2);
                  setStep2Sub("option");
                }}
                className="cursor-pointer text-xs font-bold text-violet-700 hover:underline dark:text-violet-300"
              >
                {isEn ? "Change" : "Changer"}
              </button>
            </div>

            {/* Choix de la quantité */}
            <div className="space-y-3">
              <h2 className="text-lg font-extrabold text-[#120d26] dark:text-white">
                {isEn ? "How many?" : "Combien ?"}
              </h2>

              <div className="grid grid-cols-2 gap-2.5">
                {presetQuantities.map((preset) => {
                  const presetPrice = computeOrderPrice(
                    preset,
                    ratePerThousand,
                    currency
                  );
                  const active = quantity === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setQuantity(preset);
                        setStepError(null);
                      }}
                      className={`cursor-pointer rounded-xl border px-3 py-3 text-center transition-all ${
                        active
                          ? "border-violet-600 bg-violet-50 shadow-[0_0_0_1px_rgba(124,58,237,0.2)] dark:border-violet-500 dark:bg-violet-950/60"
                          : "border-violet-200 bg-white hover:border-violet-400 dark:border-violet-800/50 dark:bg-background dark:hover:border-violet-500"
                      }`}
                    >
                      <p className="text-base font-extrabold text-[#120d26] dark:text-white">
                        {preset.toLocaleString("fr-FR")}
                      </p>
                      <p
                        className={`text-xs font-semibold ${
                          active
                            ? "text-violet-700 dark:text-violet-300"
                            : "text-[#625b7a] dark:text-[#b8b0d4]"
                        }`}
                      >
                        {formatMoney(presetPrice, currency)}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between text-xs">
                  <Label
                    htmlFor="wizard-qty"
                    className="font-semibold text-[#120d26] dark:text-white"
                  >
                    {isEn
                      ? "Or enter your own quantity:"
                      : "Ou écrivez votre propre quantité :"}
                  </Label>
                  <span className="text-[#625b7a] dark:text-[#b8b0d4]">
                    {minQ.toLocaleString("fr-FR")} – {maxQ.toLocaleString("fr-FR")}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((q) => Math.max(minQ, q - (minQ >= 100 ? 100 : 50)))
                    }
                    className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-violet-200 bg-white text-[#120d26] hover:border-violet-400 hover:bg-violet-50 dark:border-violet-800/50 dark:bg-background dark:text-white dark:hover:bg-[#221b38]"
                    aria-label="Diminuer la quantité"
                  >
                    <Minus className="size-4" />
                  </button>
                  <Input
                    id="wizard-qty"
                    type="number"
                    min={minQ}
                    max={maxQ}
                    value={quantity}
                    onChange={(e) =>
                      setQuantity(
                        Number.parseInt(e.target.value || "0", 10) || minQ
                      )
                    }
                    className="h-10 text-center text-base font-bold"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((q) => Math.min(maxQ, q + (minQ >= 100 ? 100 : 50)))
                    }
                    className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-violet-200 bg-white text-[#120d26] hover:border-violet-400 hover:bg-violet-50 dark:border-violet-800/50 dark:bg-background dark:text-white dark:hover:bg-[#221b38]"
                    aria-label="Augmenter la quantité"
                  >
                    <Plus className="size-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Lien cible */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="wizard-link"
                  className="text-xs font-bold text-[#120d26] dark:text-white"
                >
                  {isEn
                    ? "Profile or post link"
                    : "Lien de votre profil ou publication"}
                </Label>
                {linkValidation.touched && (
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold ${
                      linkValidation.valid ? "text-emerald-600" : "text-destructive"
                    }`}
                  >
                    {linkValidation.valid ? (
                      <>
                        <CheckCircle2 className="size-3.5" />
                        {isEn ? "Valid" : "Format valide"}
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="size-3.5" />
                        {isEn ? "Invalid link" : "Lien invalide"}
                      </>
                    )}
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <Input
                  id="wizard-link"
                  type="url"
                  required
                  value={targetUrl}
                  onChange={(e) => {
                    setTargetUrl(e.target.value);
                    setStepError(null);
                  }}
                  placeholder={
                    activePlatformMeta?.samplePlaceholder ?? "https://..."
                  }
                  className="h-11 flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 shrink-0 gap-1.5 px-3"
                  onClick={handlePasteClipboard}
                >
                  <ClipboardPaste className="size-4" />
                  {isEn ? "Paste" : "Coller"}
                </Button>
              </div>
              <p className="flex items-center gap-1.5 text-[11px] text-[#625b7a] dark:text-[#b8b0d4]">
                <Info className="size-3.5 shrink-0 text-violet-600 dark:text-violet-400" />
                {isEn
                  ? "Profile or post must be PUBLIC."
                  : "Votre profil ou publication doit être en mode PUBLIC."}
              </p>
            </div>

            {/* Vérification solde avant étape 4 */}
            {authed && !hasEnoughBalance && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
                <div>
                  <p className="font-bold">
                    Solde insuffisant pour passer à l&apos;étape 4
                  </p>
                  <p className="mt-0.5 text-amber-800 dark:text-amber-300">
                    Solde actuel :{" "}
                    <strong>{formatMoney(currentWalletBalance, currency)}</strong>{" "}
                    • Manque :{" "}
                    <strong>{formatMoney(missingAmount, currency)}</strong>
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setRechargeModalOpen(true)}
                  className="gap-1.5 rounded-full"
                >
                  <Wallet className="size-3.5" />
                  Recharger d&apos;abord
                </Button>
              </div>
            )}

            {stepError && (
              <div className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive">
                {stepError}
              </div>
            )}

            {/* Barre de pied d'étape style capture 4 */}
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-violet-200 bg-[#faf8ff] px-4 py-3.5 dark:border-violet-800/50 dark:bg-background">
              <div>
                <p className="text-xs font-medium text-[#625b7a] dark:text-[#b8b0d4]">
                  {quantity.toLocaleString("fr-FR")} • {categoryTitle}
                </p>
                <p className="text-xl font-extrabold text-[#120d26] dark:text-white">
                  {formatMoney(estimatedPrice, currency)}
                </p>
              </div>
              <Button
                type="button"
                size="lg"
                onClick={handleContinueToStep4}
                className="gap-1.5 rounded-full px-6 font-bold"
              >
                {isEn ? "Next" : "Suivant"}
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        )}

        {/* ÉTAPE 4 : Confirmation & Commande terminée */}
        {step === 4 && selectedService && (
          <div className="space-y-5 rounded-[14px] border border-violet-200 bg-white p-4 shadow-xs dark:border-violet-800/50 dark:bg-card sm:p-6">
            {completedOrderId ? (
              <div className="flex flex-col items-center space-y-4 py-4 text-center">
                <span className="flex size-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <CheckCircle2 className="size-8" />
                </span>
                <div className="space-y-1">
                  <h2 className="text-2xl font-extrabold text-[#120d26] dark:text-white">
                    Commande terminée !
                  </h2>
                  <p className="text-sm text-[#5b5478] dark:text-[#b8b0d4]">
                    Référence{" "}
                    <span className="font-mono font-semibold text-violet-700 dark:text-violet-300">
                      #{completedOrderId.slice(0, 8)}
                    </span>{" "}
                    • Livraison en cours de traitement automatique.
                  </p>
                </div>

                <div className="w-full max-w-md space-y-2 rounded-2xl border border-violet-200 bg-[#faf8ff] p-4 text-left text-xs dark:border-violet-800/50 dark:bg-background">
                  <div className="flex justify-between">
                    <span className="text-[#625b7a] dark:text-[#b8b0d4]">Service</span>
                    <span className="font-semibold text-[#120d26] dark:text-white">
                      {formatServiceTitle(selectedService.name)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#625b7a] dark:text-[#b8b0d4]">Quantité</span>
                    <span className="font-semibold text-[#120d26] dark:text-white">
                      {quantity.toLocaleString("fr-FR")}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#625b7a] dark:text-[#b8b0d4]">Montant débité</span>
                    <span className="font-bold text-violet-700 dark:text-violet-300">
                      {formatMoney(estimatedPrice, currency)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <Link
                    href="/orders"
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-violet-600 px-5 text-sm font-semibold text-white hover:bg-violet-700"
                  >
                    Suivre ma commande
                  </Link>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 rounded-full px-5"
                    onClick={handleResetWizard}
                  >
                    Nouvelle commande
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="space-y-1">
                  <h2 className="text-2xl font-extrabold tracking-tight text-[#120d26] dark:text-white">
                    Confirmez votre commande
                  </h2>
                  <p className="text-sm text-[#5b5478] dark:text-[#b8b0d4]">
                    Vérifiez les détails ci-dessous avant de lancer la livraison.
                  </p>
                </div>

                <div className="divide-y divide-violet-100 rounded-2xl border border-violet-200 bg-[#faf8ff] text-sm dark:divide-white/10 dark:border-violet-800/50 dark:bg-background">
                  <div className="flex items-center justify-between px-4 py-3">
                    <span className="text-[#625b7a] dark:text-[#b8b0d4]">Plateforme</span>
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#120d26] dark:text-white">
                      <PlatformIcon platform={selectedPlatform} className="size-4" />
                      {activePlatformMeta?.label}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4 px-4 py-3">
                    <span className="text-[#625b7a] dark:text-[#b8b0d4]">Service</span>
                    <span className="text-right font-semibold text-[#120d26] dark:text-white">
                      {formatServiceTitle(selectedService.name)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4 px-4 py-3">
                    <span className="shrink-0 text-[#625b7a] dark:text-[#b8b0d4]">Lien</span>
                    <span className="truncate font-mono text-xs text-[#120d26] dark:text-white">
                      {targetUrl}
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-4 py-3">
                    <span className="text-[#625b7a] dark:text-[#b8b0d4]">Quantité</span>
                    <span className="font-bold text-[#120d26] dark:text-white">
                      {quantity.toLocaleString("fr-FR")}
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-4 py-3">
                    <span className="text-[#625b7a] dark:text-[#b8b0d4]">Solde disponible</span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      {formatMoney(currentWalletBalance, currency)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-4 py-3.5">
                    <span className="font-bold text-[#120d26] dark:text-white">Total à débiter</span>
                    <span className="text-lg font-extrabold text-violet-700 dark:text-violet-300">
                      {formatMoney(estimatedPrice, currency)}
                    </span>
                  </div>
                </div>

                {stepError && (
                  <div className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive">
                    {stepError}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-full px-5"
                    onClick={() => setStep(3)}
                    disabled={submitting}
                  >
                    Modifier
                  </Button>
                  <Button
                    type="button"
                    size="lg"
                    className="flex-1 gap-2 rounded-full font-bold sm:flex-none sm:px-8"
                    onClick={handleConfirmOrder}
                    disabled={submitting}
                  >
                    {submitting ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Check className="size-4" />
                    )}
                    Confirmer la commande
                  </Button>
                </div>

                <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#625b7a] dark:text-[#b8b0d4]">
                  <ShieldCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                  Remboursement automatique sur votre solde en cas d&apos;annulation
                </p>
              </>
            )}
          </div>
        )}
      </div>

      <ExpressAuthModal
        open={authModalOpen}
        onOpenChange={setAuthModalOpen}
        onAuthenticated={async () => {
          setAuthedOverride(true);
          router.refresh();
          const latest = await fetchLatestBalance();
          const bal = latest
            ? currency === "USD"
              ? latest.usd
              : latest.xof
            : 0;
          if (bal < estimatedPrice) {
            setStepError(
              `Solde actuel : ${formatMoney(bal, currency)}. Rechargez votre compte pour passer à l'étape 4.`
            );
            setRechargeModalOpen(true);
          } else {
            setStep(4);
          }
        }}
      />

      {rechargeModalOpen && (
        <RechargeModal
          open={rechargeModalOpen}
          onOpenChange={setRechargeModalOpen}
          defaultAmount={recommendedRecharge}
          onSuccess={async () => {
            const latest = await fetchLatestBalance();
            const bal = latest
              ? currency === "USD"
                ? latest.usd
                : latest.xof
              : 0;
            if (bal >= estimatedPrice) {
              setStepError(null);
              setRechargeModalOpen(false);
              setStep(4);
            }
          }}
        />
      )}
    </div>
  );
}
