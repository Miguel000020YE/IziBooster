"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  Plus,
  Wallet,
} from "lucide-react";
import { useAppPreferences } from "@/components/providers/app-preferences";
import { RechargeModal } from "@/components/wallet/recharge-modal";
import { ReferralModal } from "@/components/wallet/referral-modal";
import { formatMoney, formatRelativeDate } from "@/lib/format";
import type { Database, TransactionStatus, TransactionType } from "@/types/database";

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
type TransactionRow = Database["public"]["Tables"]["transactions"]["Row"];

interface WalletPageClientProps {
  profile: ProfileRow;
  transactions: TransactionRow[];
  referralCount: number;
  initialRechargeOpen?: boolean;
  initialRechargeAmount?: number;
}

function getTxTypeLabel(type: TransactionType, locale: "fr" | "en"): string {
  switch (type) {
    case "deposit":
      return locale === "fr" ? "Recharge portefeuille" : "Wallet top-up";
    case "order_payment":
      return locale === "fr" ? "Paiement commande" : "Order payment";
    case "refund":
      return locale === "fr" ? "Remboursement" : "Refund";
    case "referral_commission":
      return locale === "fr" ? "Gain de parrainage" : "Referral commission";
    default:
      return type;
  }
}

function getTxStatusMeta(
  status: TransactionStatus,
  locale: "fr" | "en"
): { label: string; className: string } {
  switch (status) {
    case "completed":
      return {
        label: locale === "fr" ? "Validée" : "Completed",
        className: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
      };
    case "pending":
      return {
        label: locale === "fr" ? "En attente" : "Pending",
        className: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
      };
    case "failed":
      return {
        label: locale === "fr" ? "Échouée" : "Failed",
        className: "bg-red-500/15 text-red-700 dark:text-red-300",
      };
  }
}

export function WalletPageClient({
  profile,
  transactions,
  referralCount,
  initialRechargeOpen = false,
  initialRechargeAmount,
}: WalletPageClientProps) {
  const router = useRouter();
  const { currency, locale } = useAppPreferences();
  const [rechargeOpen, setRechargeOpen] = React.useState(initialRechargeOpen);
  const [referralOpen, setReferralOpen] = React.useState(false);

  const mainBalance =
    currency === "USD"
      ? Number(profile.balance_usd)
      : Number(profile.balance_xof);

  const totalCommissions = React.useMemo(
    () =>
      transactions
        .filter((t) => t.type === "referral_commission" && t.status === "completed")
        .reduce((acc, t) => acc + Number(t.amount), 0),
    [transactions]
  );

  return (
    <div className="space-y-6">
      {/* Carte sombre Portefeuille (style inspiré de la capture) */}
      <section className="rounded-2xl bg-[#160b21] p-5 text-white shadow-lg shadow-violet-950/15 sm:p-6">
        <p className="text-xs font-medium text-white/75">
          {locale === "fr" ? "Votre solde" : "Your balance"}
        </p>
        <p className="mt-1 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          {formatMoney(mainBalance, currency)}
        </p>

        <div className="my-4 h-px bg-white/10" />

        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-white/70">
              {locale === "fr" ? "Gains de parrainage" : "Referral earnings"}
            </p>
            <p className="mt-0.5 text-sm font-bold text-white">
              {formatMoney(totalCommissions, currency)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setReferralOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-white/20 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/12"
          >
            <span>{locale === "fr" ? "Inviter des amis" : "Invite friends"}</span>
            <ChevronRight className="size-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setRechargeOpen(true)}
          className="btn-shimmer mt-4 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-violet-600 text-sm font-semibold text-white shadow-md shadow-violet-600/30 transition-all hover:bg-violet-500 active:scale-[0.99]"
        >
          <Plus className="size-4" />
          <span>{locale === "fr" ? "Ajouter de l'argent" : "Add funds"}</span>
        </button>
      </section>

      {/* Section Activité */}
      <section className="space-y-3">
        <h1 className="text-lg font-extrabold tracking-tight text-[#120d26] dark:text-foreground">
          {locale === "fr" ? "Activité" : "Activity"}
        </h1>

        {transactions.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-violet-200/70 bg-white px-6 py-10 text-center shadow-xs dark:border-violet-800/40 dark:bg-card">
            <Wallet className="size-8 text-[#625b7a] dark:text-muted-foreground" strokeWidth={1.7} />
            <h2 className="mt-3 text-sm font-bold text-[#120d26] dark:text-foreground">
              {locale === "fr"
                ? "Aucune activité pour le moment"
                : "No activity yet"}
            </h2>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-[#625b7a] dark:text-muted-foreground">
              {locale === "fr"
                ? "Vos recharges et remboursements s'afficheront ici."
                : "Your top-ups and refunds will appear here."}
            </p>
            <button
              type="button"
              onClick={() => setRechargeOpen(true)}
              className="mt-4 inline-flex cursor-pointer items-center justify-center rounded-xl bg-[#f5f2ff] px-5 py-2.5 text-xs font-semibold text-[#120d26] transition-colors hover:bg-violet-100 dark:bg-violet-950/60 dark:text-violet-100 dark:hover:bg-violet-900/60"
            >
              {locale === "fr" ? "Ajouter de l'argent" : "Add funds"}
            </button>
          </div>
        ) : (
          <div className="divide-y divide-violet-100 overflow-hidden rounded-2xl border border-violet-200/70 bg-white shadow-xs dark:divide-white/10 dark:border-violet-800/40 dark:bg-card">
            {transactions.map((tx) => {
              const isCredit =
                tx.type === "deposit" ||
                tx.type === "refund" ||
                tx.type === "referral_commission";
              const statusMeta = getTxStatusMeta(tx.status, locale);

              return (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${
                        isCredit
                          ? "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
                          : "bg-violet-500/10 text-violet-600 dark:text-violet-300"
                      }`}
                    >
                      {isCredit ? (
                        <ArrowDownLeft className="size-4" />
                      ) : (
                        <ArrowUpRight className="size-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#120d26] dark:text-foreground">
                        {getTxTypeLabel(tx.type, locale)}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[#625b7a] dark:text-muted-foreground">
                        <span>{formatRelativeDate(tx.created_at)}</span>
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusMeta.className}`}
                        >
                          {statusMeta.label}
                        </span>
                      </div>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 text-sm font-bold ${
                      isCredit
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-[#120d26] dark:text-foreground"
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
            })}
          </div>
        )}
      </section>

      <RechargeModal
        open={rechargeOpen}
        onOpenChange={setRechargeOpen}
        defaultAmount={initialRechargeAmount}
        onSuccess={() => router.refresh()}
      />

      <ReferralModal
        open={referralOpen}
        onOpenChange={setReferralOpen}
        referralCode={profile.referral_code}
        referralCount={referralCount}
        totalCommissions={totalCommissions}
      />
    </div>
  );
}
