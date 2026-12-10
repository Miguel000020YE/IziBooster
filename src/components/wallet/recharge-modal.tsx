"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, CreditCard, Loader2, Wallet } from "lucide-react";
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
}

const PRESETS_XOF = [2000, 5000, 10000, 25000];
const PRESETS_USD = [5, 10, 25, 50];

export function RechargeModal({
  open,
  onOpenChange,
  defaultAmount,
}: RechargeModalProps) {
  const router = useRouter();
  const { currency } = useAppPreferences();
  const presets = currency === "USD" ? PRESETS_USD : PRESETS_XOF;

  const [amount, setAmount] = React.useState<number>(
    defaultAmount ?? (currency === "USD" ? 10 : 5000)
  );
  const [paymentMethod, setPaymentMethod] = React.useState<string>("wave");
  const [loading, setLoading] = React.useState(false);
  const [sandboxRef, setSandboxRef] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function handleInitiateDeposit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSandboxRef(null);
    setLoading(true);

    try {
      const res = await fetch("/api/wallet/deposit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount, currency, paymentMethod }),
      });

      const data = (await res.json()) as {
        reference?: string;
        checkoutUrl?: string;
        mode?: "live" | "sandbox";
        error?: string;
      };

      if (!res.ok || !data.checkoutUrl) {
        setError(data.error || "Impossible de démarrer la recharge.");
        return;
      }

      if (data.mode === "sandbox" && data.reference) {
        setSandboxRef(data.reference);
      } else {
        window.location.href = data.checkoutUrl;
      }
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
      onOpenChange(false);
      router.refresh();
    } catch {
      setError("Erreur réseau.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Wallet className="size-5 text-primary" />
          Recharger mon portefeuille
        </DialogTitle>
        <DialogDescription>
          Crédit instantané par Wave, Orange Money, MTN MoMo, Moov ou Carte.
        </DialogDescription>
      </DialogHeader>

      {sandboxRef ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm">
            <p className="font-semibold text-emerald-700 dark:text-emerald-300">
              Mode Sandbox détecté
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Aucune clé FedaPay/CinetPay de production n&apos;est configurée.
              Référence : <span className="font-mono">{sandboxRef}</span>
            </p>
          </div>
          {error && (
            <p className="text-xs text-destructive">{error}</p>
          )}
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
                  className={`rounded-lg border py-2 text-xs font-semibold transition-colors ${
                    amount === preset
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border hover:bg-muted"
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
              {PAYMENT_METHODS.map((method) => (
                <button
                  key={method.id}
                  type="button"
                  onClick={() => setPaymentMethod(method.id)}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                    paymentMethod === method.id
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border hover:bg-muted"
                  }`}
                >
                  <CreditCard className="size-3.5" />
                  {method.label}
                </button>
              ))}
            </div>
          </div>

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
