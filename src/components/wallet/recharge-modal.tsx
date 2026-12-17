"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  CreditCard,
  Loader2,
  Phone,
  RefreshCw,
  Smartphone,
  Wallet,
} from "lucide-react";
import { useAppPreferences } from "@/components/providers/app-preferences";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PAYMENT_METHODS } from "@/lib/constants/platforms";
import { formatMoney } from "@/lib/format";

interface RechargeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultAmount?: number;
  onSuccess?: () => void;
}

interface DynamicPaymentMethod {
  id: string;
  code: string;
  label: string;
  gateway: "feexpay" | "fedapay" | "cinetpay" | "manual";
  requires_phone: boolean;
  instructions: string | null;
}

const DEFAULT_DYNAMIC_METHODS: DynamicPaymentMethod[] = PAYMENT_METHODS.map(
  (m) => ({
    id: m.id,
    code: m.id,
    label: m.label,
    gateway: "feexpay",
    requires_phone: m.id !== "card",
    instructions: null,
  })
);

const PRESETS_XOF = [2000, 5000, 10000, 25000];
const PRESETS_USD = [5, 10, 25, 50];

const COUNTRY_CODES = [
  { code: "229", label: "BJ (+229)" },
  { code: "225", label: "CI (+225)" },
  { code: "221", label: "SN (+221)" },
  { code: "228", label: "TG (+228)" },
  { code: "226", label: "BF (+226)" },
  { code: "223", label: "ML (+223)" },
  { code: "242", label: "CG (+242)" },
  { code: "", label: "Autre" },
] as const;

function buildFullPhone(countryCode: string, rawInput: string): string {
  const digits = rawInput.replace(/\D/g, "");
  if (!digits) return "";
  if (!countryCode || digits.startsWith(countryCode)) {
    return digits;
  }
  return `${countryCode}${digits}`;
}

export function RechargeModal({
  open,
  onOpenChange,
  defaultAmount,
  onSuccess,
}: RechargeModalProps) {
  const router = useRouter();
  const { currency } = useAppPreferences();
  const presets = currency === "USD" ? PRESETS_USD : PRESETS_XOF;

  const [amount, setAmount] = React.useState<number>(
    defaultAmount ?? (currency === "USD" ? 10 : 5000)
  );
  const [availableMethods, setAvailableMethods] = React.useState<
    DynamicPaymentMethod[]
  >(DEFAULT_DYNAMIC_METHODS);
  const [paymentMethod, setPaymentMethod] = React.useState<string>("mobile_money");
  const [countryCode, setCountryCode] = React.useState<string>("229");
  const [phoneInput, setPhoneInput] = React.useState<string>("");
  const [loading, setLoading] = React.useState(false);
  const [checkingStatus, setCheckingStatus] = React.useState(false);
  const [sandboxRef, setSandboxRef] = React.useState<string | null>(null);
  const [pendingRef, setPendingRef] = React.useState<string | null>(null);
  const [manualResult, setManualResult] = React.useState<{
    reference: string;
    instructions: string | null;
  } | null>(null);
  const [completedSuccess, setCompletedSuccess] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    let active = true;
    fetch("/api/payment-methods", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: { methods?: DynamicPaymentMethod[] }) => {
        if (!active || !data.methods || data.methods.length === 0) return;
        setAvailableMethods(data.methods);
        setPaymentMethod((prev) =>
          data.methods!.some((m) => m.code === prev)
            ? prev
            : data.methods![0].code
        );
      })
      .catch(() => {
        // Conserve les moyens par défaut
      });
    return () => {
      active = false;
    };
  }, [open]);

  const activeMethodObj =
    availableMethods.find((m) => m.code === paymentMethod) ??
    availableMethods[0];
  const requiresPhone = activeMethodObj
    ? activeMethodObj.requires_phone && activeMethodObj.code !== "card"
    : paymentMethod !== "card";

  const checkPendingStatus = React.useCallback(
    async (reference: string) => {
      setCheckingStatus(true);
      try {
        const res = await fetch(
          `/api/wallet/deposit/status?reference=${encodeURIComponent(reference)}`,
          { cache: "no-store" }
        );
        const data = (await res.json()) as {
          status?: "pending" | "completed" | "failed";
          reason?: string | null;
        };

        if (data.status === "completed") {
          setPendingRef(null);
          setCompletedSuccess(true);
          onSuccess?.();
          router.refresh();
        } else if (data.status === "failed") {
          setPendingRef(null);
          setError(
            data.reason
              ? `Paiement échoué (${data.reason}).`
              : "Le paiement n'a pas été validé par l'opérateur."
          );
        }
      } catch {
        // Ignorer les erreurs réseau ponctuelles pendant le polling
      } finally {
        setCheckingStatus(false);
      }
    },
    [onSuccess, router]
  );

  React.useEffect(() => {
    if (!open || !pendingRef) return;

    let attempts = 0;
    const interval = window.setInterval(() => {
      attempts += 1;
      if (attempts > 40) {
        window.clearInterval(interval);
        return;
      }
      void checkPendingStatus(pendingRef);
    }, 3500);

    return () => window.clearInterval(interval);
  }, [open, pendingRef, checkPendingStatus]);

  function resetModalState() {
    setSandboxRef(null);
    setPendingRef(null);
    setManualResult(null);
    setCompletedSuccess(false);
    setError(null);
  }

  function handleClose(nextOpen: boolean) {
    if (!nextOpen) {
      resetModalState();
    }
    onOpenChange(nextOpen);
  }

  async function handleInitiateDeposit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSandboxRef(null);
    setPendingRef(null);
    setManualResult(null);
    setCompletedSuccess(false);

    const fullPhone = buildFullPhone(countryCode, phoneInput);
    if (requiresPhone && fullPhone.length < 8) {
      setError("Veuillez saisir un numéro Mobile Money valide.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/wallet/deposit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount,
          currency,
          paymentMethod,
          phoneNumber: fullPhone || undefined,
        }),
      });

      const data = (await res.json()) as {
        reference?: string;
        checkoutUrl?: string;
        status?: "pending" | "completed" | "failed";
        gateway?: string;
        gatewayConfigured?: boolean;
        mode?: "live" | "sandbox" | "manual";
        instructions?: string | null;
        error?: string;
      };

      if (!res.ok) {
        setError(data.error || "Impossible de démarrer la recharge.");
        return;
      }

      if (data.status === "completed") {
        setCompletedSuccess(true);
        onSuccess?.();
        router.refresh();
        return;
      }

      if (data.mode === "manual" && data.reference) {
        setManualResult({
          reference: data.reference,
          instructions: data.instructions ?? null,
        });
        return;
      }

      if (!data.gatewayConfigured && data.mode === "sandbox" && data.reference) {
        setSandboxRef(data.reference);
        return;
      }

      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }

      if (data.reference) {
        setPendingRef(data.reference);
        return;
      }

      setError("Réponse de paiement inattendue.");
    } catch {
      setError("Erreur réseau lors de la création du paiement.");
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirmSandbox() {
    if (!sandboxRef) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/wallet/sandbox-confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference: sandboxRef }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Échec confirmation sandbox.");
        return;
      }
      setSandboxRef(null);
      setCompletedSuccess(true);
      onSuccess?.();
      router.refresh();
    } catch {
      setError("Erreur réseau.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Wallet className="size-5 text-primary" />
          Recharger mon portefeuille
        </DialogTitle>
        <DialogDescription>
          Paiement instantané et sécurisé pour créditer votre solde.
        </DialogDescription>
      </DialogHeader>

      {completedSuccess ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm">
            <p className="flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="size-4" />
              Portefeuille crédité avec succès !
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Votre solde a été mis à jour ({formatMoney(amount, currency)}).
            </p>
          </div>
          <Button
            type="button"
            className="w-full"
            onClick={() => handleClose(false)}
          >
            Fermer et continuer
          </Button>
        </div>
      ) : manualResult ? (
        <div className="space-y-4">
          <div className="space-y-2 rounded-xl border border-violet-200 bg-violet-50/70 p-4 text-sm dark:border-violet-800/50 dark:bg-violet-950/40">
            <p className="font-semibold text-violet-800 dark:text-violet-200">
              Demande enregistrée ({formatMoney(amount, currency)})
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {manualResult.instructions ||
                "Suivez les instructions du moyen de paiement sélectionné. Votre solde sera crédité dès validation."}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Référence :{" "}
              <span className="font-mono font-semibold text-foreground">
                {manualResult.reference}
              </span>
            </p>
          </div>
          <Button
            type="button"
            className="w-full"
            onClick={() => handleClose(false)}
          >
            Compris
          </Button>
        </div>
      ) : pendingRef ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-violet-200 bg-violet-50/70 p-4 text-sm dark:border-violet-800/50 dark:bg-violet-950/40">
            <p className="flex items-center gap-2 font-semibold text-violet-800 dark:text-violet-200">
              <Smartphone className="size-4 animate-pulse text-violet-600 dark:text-violet-300" />
              Validez le paiement sur votre téléphone
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              Une demande Mobile Money de{" "}
              <strong className="text-foreground">
                {formatMoney(amount, currency)}
              </strong>{" "}
              a été envoyée au{" "}
              <span className="font-mono text-foreground">
                +{buildFullPhone(countryCode, phoneInput)}
              </span>
              . Confirmez avec votre code secret sur votre téléphone.
            </p>
            <p className="mt-2 text-[11px] text-muted-foreground">
              Référence : <span className="font-mono">{pendingRef}</span>
            </p>
          </div>

          {error && <p className="text-xs text-destructive">{error}</p>}

          <div className="flex gap-2">
            <Button
              type="button"
              className="flex-1 gap-2"
              onClick={() => checkPendingStatus(pendingRef)}
              disabled={checkingStatus}
            >
              {checkingStatus ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <RefreshCw className="size-4" />
              )}
              Vérifier le paiement
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={resetModalState}
              disabled={checkingStatus}
            >
              Annuler
            </Button>
          </div>
        </div>
      ) : sandboxRef ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm">
            <p className="font-semibold text-emerald-700 dark:text-emerald-300">
              Mode Sandbox local détecté
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Aucune clé FeexPay/FedaPay/CinetPay n&apos;est encore renseignée.
              Référence : <span className="font-mono">{sandboxRef}</span>
            </p>
          </div>
          {error && <p className="text-xs text-destructive">{error}</p>}
          <Button
            type="button"
            className="w-full gap-2"
            onClick={handleConfirmSandbox}
            disabled={loading}
          >
            {loading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <CheckCircle2 className="size-4" />
            )}
            Simuler le paiement réussi ({formatMoney(amount, currency)})
          </Button>
        </div>
      ) : (
        <form onSubmit={handleInitiateDeposit} className="space-y-4">
          <div className="space-y-2">
            <Label>Montant à créditer ({currency})</Label>
            <div className="grid grid-cols-4 gap-2">
              {presets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(preset)}
                  className={`rounded-full border py-2 text-xs font-semibold transition-colors ${
                    amount === preset
                      ? "border-violet-600 bg-violet-50 text-violet-800 shadow-[0_0_0_1px_rgba(124,58,237,0.2)] dark:border-violet-500 dark:bg-violet-950/70 dark:text-violet-200"
                      : "border-violet-200 bg-white text-[#4b4466] hover:border-violet-400 hover:bg-violet-50/50 dark:border-violet-800/60 dark:bg-background dark:text-[#d8d1f0] dark:hover:bg-[#221b38]"
                  }`}
                >
                  {formatMoney(preset, currency)}
                </button>
              ))}
            </div>
            <Input
              type="number"
              min={currency === "USD" ? 1 : 500}
              step={currency === "USD" ? 1 : 100}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value) || 0)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label>Moyen de paiement</Label>
            <div className="grid grid-cols-2 gap-2">
              {availableMethods.map((method) => (
                <button
                  key={method.code}
                  type="button"
                  onClick={() => setPaymentMethod(method.code)}
                  className={`flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors ${
                    paymentMethod === method.code
                      ? "border-violet-600 bg-violet-50 text-violet-800 shadow-[0_0_0_1px_rgba(124,58,237,0.2)] dark:border-violet-500 dark:bg-violet-950/70 dark:text-violet-200"
                      : "border-violet-200 bg-white text-[#4b4466] hover:border-violet-400 hover:bg-violet-50/50 dark:border-violet-800/60 dark:bg-background dark:text-[#d8d1f0] dark:hover:bg-[#221b38]"
                  }`}
                >
                  <CreditCard className="size-3.5 shrink-0" />
                  <span className="truncate">{method.label}</span>
                </button>
              ))}
            </div>
            {activeMethodObj?.instructions && (
              <p className="rounded-lg border border-violet-200/70 bg-violet-50/50 px-3 py-2 text-xs text-muted-foreground dark:border-violet-800/50 dark:bg-violet-950/30">
                {activeMethodObj.instructions}
              </p>
            )}
          </div>

          {requiresPhone && (
            <div className="space-y-1.5">
              <Label htmlFor="recharge-phone">Numéro Mobile Money</Label>
              <div className="flex gap-2">
                <select
                  aria-label="Indicatif pays"
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="h-9 rounded-md border border-input bg-background px-2 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  {COUNTRY_CODES.map((c) => (
                    <option key={c.label} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <div className="relative flex-1">
                  <Phone className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" />
                  <Input
                    id="recharge-phone"
                    type="tel"
                    inputMode="numeric"
                    required
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="Ex: 0197000000"
                    className="pl-9"
                  />
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Vous recevrez la demande de validation ou serez redirigé vers votre portefeuille.
              </p>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {error}
            </div>
          )}

          <Button type="submit" className="w-full" size="lg" disabled={loading}>
            {loading && <Loader2 className="mr-2 size-4 animate-spin" />}
            Payer {formatMoney(amount, currency)}
          </Button>
        </form>
      )}
    </Dialog>
  );
}
