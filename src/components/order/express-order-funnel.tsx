"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Clock,
  Info,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Wallet,
  Zap,
} from "lucide-react";
import { ExpressAuthModal } from "@/components/auth/express-auth-modal";
import { PlatformIcon } from "@/components/icons/platform-icon";
import { useAppPreferences } from "@/components/providers/app-preferences";
import { RechargeModal } from "@/components/wallet/recharge-modal";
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
import type { PublicService } from "@/lib/catalog/fallback-services";
import { SMM_PLATFORMS } from "@/lib/constants/platforms";
import { computeOrderPrice, formatMoney } from "@/lib/format";
import type { SmmPlatform } from "@/types/database";

const PENDING_ORDER_STORAGE_KEY = "izibooster_pending_order";
const DRAFT_EVENT = "izibooster:draft-change";

interface PendingOrderDraft {
  platform: SmmPlatform;
  serviceId: string;
  targetUrl: string;
  quantity: number;
}

function subscribeDraft(callback: () => void) {
  window.addEventListener(DRAFT_EVENT, callback);
  return () => window.removeEventListener(DRAFT_EVENT, callback);
}

function getDraftSnapshot(): string | null {
  try {
    return sessionStorage.getItem(PENDING_ORDER_STORAGE_KEY);
  } catch {
    return null;
  }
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

  const rawDraft = React.useSyncExternalStore(
    subscribeDraft,
    getDraftSnapshot,
    () => null
  );

  const savedDraft = React.useMemo<PendingOrderDraft | null>(() => {
    if (!rawDraft) return null;
    try {
      const parsed = JSON.parse(rawDraft) as PendingOrderDraft;
      if (initialServiceId && parsed.serviceId !== initialServiceId) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }, [rawDraft, initialServiceId]);

  const [platformOverride, setPlatformOverride] =
    React.useState<SmmPlatform | null>(null);
  const [serviceIdOverride, setServiceIdOverride] =
    React.useState<string | null>(null);
  const [targetUrlOverride, setTargetUrlOverride] =
    React.useState<string | null>(null);
  const [quantityOverride, setQuantityOverride] =
    React.useState<number | null>(null);

  const selectedPlatform =
    platformOverride ?? savedDraft?.platform ?? initialPlatform;

  const platformServices = React.useMemo(
    () => services.filter((s) => s.platform === selectedPlatform),
    [services, selectedPlatform]
  );

  const selectedService = React.useMemo(() => {
    const candidateId =
      serviceIdOverride ?? savedDraft?.serviceId ?? initialServiceId;
    return (
      platformServices.find((s) => s.id === candidateId) ??
      platformServices[0] ??
      services[0]
    );
  }, [
    platformServices,
    serviceIdOverride,
    savedDraft?.serviceId,
    initialServiceId,
    services,
  ]);

  const targetUrl = targetUrlOverride ?? savedDraft?.targetUrl ?? "";
  const quantity =
    quantityOverride ??
    savedDraft?.quantity ??
    (selectedService?.min_quantity
      ? Math.max(selectedService.min_quantity, 1000)
      : 1000);

  const [authModalOpen, setAuthModalOpen] = React.useState(false);
  const [rechargeModalOpen, setRechargeModalOpen] = React.useState(false);
  const [categoryFilter, setCategoryFilter] = React.useState<string>("all");
  const [submitting, setSubmitting] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error" | "insufficient";
    message: string;
  } | null>(null);

  const platformCategories = React.useMemo(() => {
    const unique = Array.from(
      new Set(platformServices.map((s) => s.category).filter(Boolean))
    );
    return unique;
  }, [platformServices]);

  const visibleServices = React.useMemo(() => {
    if (categoryFilter === "all") return platformServices;
    const filtered = platformServices.filter(
      (s) => s.category === categoryFilter
    );
    return filtered.length > 0 ? filtered : platformServices;
  }, [platformServices, categoryFilter]);

  const activeWalletBalance =
    currency === "USD" ? walletBalanceUsd : walletBalanceXof;

  function setSelectedPlatform(platform: SmmPlatform) {
    setPlatformOverride(platform);
  }
  function setSelectedServiceId(id: string) {
    setServiceIdOverride(id);
  }
  function setTargetUrl(url: string) {
    setTargetUrlOverride(url);
  }
  function setQuantity(next: number | ((prev: number) => number)) {
    if (typeof next === "function") {
      setQuantityOverride((prev) => next(prev ?? quantity));
    } else {
      setQuantityOverride(next);
    }
  }

  // Synchronise le service et la quantité min/max lors du changement de plateforme
  function handlePlatformSelect(platform: SmmPlatform) {
    setSelectedPlatform(platform);
    setCategoryFilter("all");
    setFeedback(null);
    const first = services.find((s) => s.platform === platform);
    if (first) {
      setSelectedServiceId(first.id);
      setQuantity((prev) =>
        Math.min(first.max_quantity, Math.max(first.min_quantity, prev))
      );
    }
  }

  function handleServiceChange(serviceId: string) {
    setSelectedServiceId(serviceId);
    setFeedback(null);
    const svc = services.find((s) => s.id === serviceId);
    if (svc) {
      setQuantity((prev) =>
        Math.min(svc.max_quantity, Math.max(svc.min_quantity, prev))
      );
    }
  }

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

  const ratePerThousand = selectedService
    ? currency === "USD"
      ? Number(selectedService.sale_rate_usd)
      : Number(selectedService.sale_rate_xof)
    : 0;

  const estimatedPrice = computeOrderPrice(quantity, ratePerThousand, currency);

  async function handlePasteClipboard() {
    try {
      const text = await navigator.clipboard.readText();
      if (text) setTargetUrl(text.trim());
    } catch {
      setFeedback({
        type: "error",
        message: "Accès au presse-papiers refusé par le navigateur. Collez manuellement (Ctrl+V).",
      });
    }
  }

  async function submitOrderRequest() {
    if (!selectedService) return;

    setSubmitting(true);
    setFeedback(null);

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
        persistDraft();
        setAuthModalOpen(true);
        return;
      }

      if (response.status === 402 || data.code === "insufficient_balance") {
        setFeedback({
          type: "insufficient",
          message:
            data.error ||
            "Solde insuffisant pour cette commande. Rechargez votre portefeuille en 10s via Wave ou Orange Money.",
        });
        return;
      }

      if (!response.ok || !data.ok) {
        setFeedback({
          type: "error",
          message: data.error || "Impossible d'envoyer la commande.",
        });
        return;
      }

      try {
        sessionStorage.removeItem(PENDING_ORDER_STORAGE_KEY);
        window.dispatchEvent(new Event(DRAFT_EVENT));
      } catch {
        // ignore
      }

      setFeedback({
        type: "success",
        message: `Commande confirmée (#${data.orderId?.slice(0, 8)}) ! Suivez la livraison en direct depuis votre tableau de bord.`,
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message: "Erreur réseau lors de l'envoi de la commande.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  function persistDraft() {
    if (!selectedService) return;
    const draft: PendingOrderDraft = {
      platform: selectedPlatform,
      serviceId: selectedService.id,
      targetUrl: targetUrl.trim(),
      quantity,
    };
    try {
      sessionStorage.setItem(PENDING_ORDER_STORAGE_KEY, JSON.stringify(draft));
      window.dispatchEvent(new Event(DRAFT_EVENT));
    } catch {
      // ignore
    }
  }

  async function handleOrderSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);

    if (!selectedService) return;

    if (!linkValidation.valid) {
      setFeedback({
        type: "error",
        message:
          "Veuillez saisir un lien valide correspondant à la plateforme choisie.",
      });
      return;
    }

    if (
      quantity < selectedService.min_quantity ||
      quantity > selectedService.max_quantity
    ) {
      setFeedback({
        type: "error",
        message: `La quantité doit être comprise entre ${selectedService.min_quantity} et ${selectedService.max_quantity}.`,
      });
      return;
    }

    persistDraft();

    if (!isAuthenticated) {
      setAuthModalOpen(true);
      return;
    }

    await submitOrderRequest();
  }

  const activePlatformMeta = SMM_PLATFORMS.find(
    (p) => p.id === selectedPlatform
  );

  const minQ = selectedService?.min_quantity ?? 50;
  const maxQ = selectedService?.max_quantity ?? 100000;
  const quickPresets = [500, 1000, 5000, 10000].filter(
    (q) => q >= minQ && q <= maxQ
  );

  return (
    <Card
      id="commander"
      className="relative border-violet-200/90 bg-white shadow-[0_18px_45px_-20px_rgba(124,58,237,0.2)]"
    >
      <CardHeader className="border-b border-violet-100 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-xl font-extrabold text-[#120d26]">
              <span className="flex size-7 items-center justify-center rounded-full bg-violet-100 text-violet-700">
                <Zap className="size-4" />
              </span>
              {isEn ? "Express Order Funnel" : "Tunnel d'achat express"}
            </CardTitle>
            <CardDescription>
              {isEn
                ? "Configure your boost in 4 steps — no social password needed."
                : "Configurez votre boost en 4 étapes — sans mot de passe requis."}
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => setRechargeModalOpen(true)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-violet-300 bg-violet-50 px-3.5 py-1.5 text-xs font-semibold text-violet-800 transition-colors hover:bg-violet-100"
              >
                <Wallet className="size-3.5 text-violet-600" />
                <span>
                  {isEn ? "Balance" : "Solde"} :{" "}
                  {formatMoney(activeWalletBalance, currency)}
                </span>
                <span className="inline-flex items-center gap-0.5 rounded-full bg-violet-600 px-2 py-0.5 text-[10px] font-bold text-white">
                  <Plus className="size-3" />
                  {isEn ? "Top up" : "Recharger"}
                </span>
              </button>
            ) : (
              <Badge
                variant="secondary"
                className="gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700"
              >
                <ShieldCheck className="size-3.5 text-emerald-600" />
                {isEn ? "24/7 Automated Delivery" : "Livraison automatique 24/7"}
              </Badge>
            )}
          </div>
        </div>

        {/* Barre de progression 4 étapes */}
        <div className="mt-4 hidden items-center justify-between gap-2 rounded-xl border border-violet-100 bg-[#faf8ff] px-4 py-2.5 sm:flex">
          {[
            { n: 1, label: isEn ? "Platform" : "Plateforme", done: true },
            { n: 2, label: isEn ? "Service" : "Service", done: Boolean(selectedService) },
            { n: 3, label: isEn ? "Target link" : "Lien cible", done: linkValidation.valid },
            { n: 4, label: isEn ? "Quantity" : "Quantité", done: quantity >= minQ },
          ].map((step, idx, arr) => (
            <React.Fragment key={step.n}>
              <div className="flex items-center gap-2 text-xs font-semibold">
                <span
                  className={`flex size-5 items-center justify-center rounded-full text-[11px] font-bold ${
                    step.done
                      ? "bg-violet-600 text-white"
                      : "border border-violet-300 bg-white text-violet-700"
                  }`}
                >
                  {step.n}
                </span>
                <span className={step.done ? "text-[#120d26]" : "text-[#625b7a]"}>
                  {step.label}
                </span>
              </div>
              {idx < arr.length - 1 && (
                <div className="h-px flex-1 bg-violet-200/80" />
              )}
            </React.Fragment>
          ))}
        </div>
      </CardHeader>

      <CardContent className="pt-6">
        <form onSubmit={handleOrderSubmit} className="space-y-6">
          {/* Étape 1 : Choix de la plateforme */}
          <div className="space-y-2.5">
            <Label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-violet-700">
              <span className="inline-flex size-5 items-center justify-center rounded-full bg-violet-100 text-[11px] font-bold text-violet-700">
                1
              </span>
              {isEn ? "Choose platform" : "Choisissez la plateforme"}
            </Label>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
              {SMM_PLATFORMS.map((platform) => {
                const active = platform.id === selectedPlatform;
                return (
                  <button
                    key={platform.id}
                    type="button"
                    onClick={() => handlePlatformSelect(platform.id)}
                    className={`flex cursor-pointer items-center justify-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold transition-all duration-150 ${
                      active
                        ? "border-violet-600 bg-violet-50 text-violet-800 shadow-[0_0_0_1px_rgba(124,58,237,0.2)]"
                        : "border-violet-200/80 bg-white text-[#4b4466] hover:border-violet-400 hover:bg-violet-50/50 hover:text-violet-800"
                    }`}
                  >
                    <PlatformIcon platform={platform.id} className="size-4 shrink-0" />
                    <span>{platform.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Étape 2 : Choix du service par catégorie + cartes cliquables */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-violet-700">
                <span className="inline-flex size-5 items-center justify-center rounded-full bg-violet-100 text-[11px] font-bold text-violet-700">
                  2
                </span>
                {isEn ? "Select service" : "Choisissez le service"}
              </Label>

              {platformCategories.length > 1 && (
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCategoryFilter("all")}
                    className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                      categoryFilter === "all"
                        ? "border-violet-600 bg-violet-600 text-white"
                        : "border-violet-200 bg-white text-[#5b5478] hover:border-violet-400"
                    }`}
                  >
                    {isEn ? "All" : "Tout"}
                  </button>
                  {platformCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setCategoryFilter(cat);
                        const firstInCat = platformServices.find(
                          (s) => s.category === cat
                        );
                        if (firstInCat) handleServiceChange(firstInCat.id);
                      }}
                      className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                        categoryFilter === cat
                          ? "border-violet-600 bg-violet-600 text-white"
                          : "border-violet-200 bg-white text-[#5b5478] hover:border-violet-400"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid max-h-72 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {visibleServices.map((svc) => {
                const isSelected = selectedService?.id === svc.id;
                const svcRate =
                  currency === "USD"
                    ? Number(svc.sale_rate_usd)
                    : Number(svc.sale_rate_xof);
                return (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={() => handleServiceChange(svc.id)}
                    className={`flex cursor-pointer flex-col justify-between gap-2 rounded-xl border p-3 text-left transition-all ${
                      isSelected
                        ? "border-violet-600 bg-violet-50/70 shadow-[0_0_0_1px_rgba(124,58,237,0.2)]"
                        : "border-violet-200/80 bg-white hover:border-violet-400 hover:bg-violet-50/30"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-0.5">
                        <p className="text-sm font-semibold leading-snug text-[#120d26]">
                          {svc.name}
                        </p>
                        {svc.description && (
                          <p className="line-clamp-1 text-xs text-[#625b7a]">
                            {svc.description}
                          </p>
                        )}
                      </div>
                      <span
                        className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border ${
                          isSelected
                            ? "border-violet-600 bg-violet-600 text-white"
                            : "border-violet-200 bg-white"
                        }`}
                      >
                        {isSelected && <Check className="size-3" />}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge
                          variant="outline"
                          className="rounded-full border-violet-200 bg-white px-2 py-0 text-[10px] text-[#4b4466]"
                        >
                          <Clock className="mr-1 size-2.5 text-violet-600" />
                          {svc.average_speed || "Rapide"}
                        </Badge>
                        {svc.refill_available && (
                          <Badge
                            variant="secondary"
                            className="rounded-full bg-emerald-50 px-2 py-0 text-[10px] text-emerald-700"
                          >
                            <RefreshCw className="mr-1 size-2.5" />
                            Refill
                          </Badge>
                        )}
                      </div>
                      <span className="text-xs font-extrabold text-violet-700">
                        {formatMoney(svcRate, currency)} / 1k
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Étape 3 : Lien cible avec validation regex + Coller */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label
                htmlFor="target-url"
                className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-violet-700"
              >
                <span className="inline-flex size-5 items-center justify-center rounded-full bg-violet-100 text-[11px] font-bold text-violet-700">
                  3
                </span>
                {isEn
                  ? "Profile or post link"
                  : "Lien de votre profil ou publication"}
              </Label>
              {linkValidation.touched && (
                <span
                  className={`inline-flex items-center gap-1 text-xs font-medium ${
                    linkValidation.valid
                      ? "text-emerald-600"
                      : "text-destructive"
                  }`}
                >
                  {linkValidation.valid ? (
                    <>
                      <CheckCircle2 className="size-3.5" />
                      {isEn ? "Valid format" : "Format valide"}
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="size-3.5" />
                      {isEn
                        ? `Invalid link for ${activePlatformMeta?.label}`
                        : `Lien invalide pour ${activePlatformMeta?.label}`}
                    </>
                  )}
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <Input
                id="target-url"
                type="url"
                required
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                placeholder={
                  activePlatformMeta?.samplePlaceholder ?? "https://..."
                }
                aria-invalid={linkValidation.touched && !linkValidation.valid}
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
            <p className="flex items-center gap-1.5 text-[11px] text-[#625b7a]">
              <Info className="size-3.5 shrink-0 text-violet-600" />
              {isEn
                ? "Make sure your profile or post is set to PUBLIC before ordering."
                : "Assurez-vous que votre profil ou publication est en mode PUBLIC avant de commander."}
            </p>
          </div>

          {/* Étape 4 : Quantité & estimation en direct */}
          <div className="grid gap-4 rounded-2xl border border-violet-200 bg-[#faf8ff] p-4 sm:grid-cols-2 sm:items-center">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="quantity-input"
                  className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-violet-700"
                >
                  <span className="inline-flex size-5 items-center justify-center rounded-full bg-violet-100 text-[11px] font-bold text-violet-700">
                    4
                  </span>
                  {isEn ? "Quantity" : "Quantité"} ({minQ.toLocaleString("fr-FR")} –{" "}
                  {maxQ.toLocaleString("fr-FR")})
                </Label>
              </div>
              <input
                type="range"
                min={minQ}
                max={Math.min(maxQ, 50000)}
                step={minQ >= 100 ? 50 : 10}
                value={Math.min(quantity, Math.min(maxQ, 50000))}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="w-full cursor-pointer accent-violet-600"
                aria-label="Curseur de quantité"
              />
              <div className="flex items-center gap-2">
                <Input
                  id="quantity-input"
                  type="number"
                  min={minQ}
                  max={maxQ}
                  value={quantity}
                  onChange={(e) =>
                    setQuantity(Number.parseInt(e.target.value || "0", 10) || minQ)
                  }
                  className="h-9 w-32 bg-white font-semibold"
                />
                <div className="flex flex-wrap gap-1.5">
                  {quickPresets.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setQuantity(preset)}
                      className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-all ${
                        quantity === preset
                          ? "border-violet-600 bg-violet-50 text-violet-800 shadow-[0_0_0_1px_rgba(124,58,237,0.2)]"
                          : "border-violet-200 bg-white text-[#5b5478] hover:border-violet-400 hover:text-violet-800"
                      }`}
                    >
                      {preset.toLocaleString("fr-FR")}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="card-3d flex flex-col justify-between gap-3 rounded-2xl p-4">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#625b7a]">
                  {isEn ? "Estimated total" : "Total estimé"}
                </span>
                <span className="text-2xl font-extrabold tracking-tight text-violet-700">
                  {formatMoney(estimatedPrice, currency)}
                </span>
              </div>
              <Button
                type="submit"
                size="lg"
                className="h-11 w-full gap-2 rounded-full text-sm font-bold tracking-wide"
                disabled={submitting}
              >
                {submitting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Zap className="size-4" />
                )}
                {isEn ? "Order now" : "Commander maintenant"}
              </Button>
            </div>
          </div>

          {feedback && (
            <div
              className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 text-sm ${
                feedback.type === "success"
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "border-destructive/40 bg-destructive/10 text-destructive"
              }`}
            >
              <span>{feedback.message}</span>
              {feedback.type === "success" && (
                <Link
                  href="/dashboard"
                  className="inline-flex h-8 items-center rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Voir mon suivi
                </Link>
              )}
              {feedback.type === "insufficient" && (
                <button
                  type="button"
                  onClick={() => setRechargeModalOpen(true)}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-violet-600 px-3.5 text-xs font-semibold text-white hover:bg-violet-700"
                >
                  <Wallet className="size-3.5" />
                  Recharger maintenant (FeexPay)
                </button>
              )}
            </div>
          )}
        </form>
      </CardContent>

      <ExpressAuthModal
        open={authModalOpen}
        onOpenChange={setAuthModalOpen}
        onAuthenticated={() => {
          router.refresh();
          void submitOrderRequest();
        }}
      />

      <RechargeModal
        open={rechargeModalOpen}
        onOpenChange={setRechargeModalOpen}
        defaultAmount={Math.max(
          currency === "USD" ? 1 : 500,
          Math.ceil(estimatedPrice)
        )}
      />
    </Card>
  );
}
