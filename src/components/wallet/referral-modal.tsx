"use client";

import * as React from "react";
import { Check, Copy, Gift, Share2 } from "lucide-react";
import { useAppPreferences } from "@/components/providers/app-preferences";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { formatMoney } from "@/lib/format";

interface ReferralModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  referralCode?: string | null;
  referralCount: number;
  totalCommissions: number;
}

export function ReferralModal({
  open,
  onOpenChange,
  referralCode,
  referralCount,
  totalCommissions,
}: ReferralModalProps) {
  const { currency, locale } = useAppPreferences();
  const [copied, setCopied] = React.useState(false);

  const referralUrl = React.useMemo(() => {
    const code = referralCode || "";
    if (!code) return "";
    if (typeof window !== "undefined") {
      return `${window.location.origin}/inscription?ref=${code}`;
    }
    return `https://www.izibooster.site/inscription?ref=${code}`;
  }, [referralCode]);

  async function handleCopy() {
    if (!referralUrl) return;
    try {
      await navigator.clipboard.writeText(referralUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  }

  async function handleShare() {
    if (!referralUrl) return;
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: "IziBooster",
          text:
            locale === "fr"
              ? "Rejoins IziBooster avec mon lien et booste tes réseaux sociaux :"
              : "Join IziBooster with my link and grow your social media:",
          url: referralUrl,
        });
        return;
      } catch {
        // Fallback vers copie si annulé ou non supporté
      }
    }
    await handleCopy();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Gift className="size-5 text-violet-600" />
          {locale === "fr" ? "Inviter des amis" : "Invite friends"}
        </DialogTitle>
        <DialogDescription>
          {locale === "fr"
            ? "Gagnez 7% automatiquement sur chaque recharge effectuée par vos amis."
            : "Earn 7% automatically on every top-up made by your invited friends."}
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-violet-200/80 bg-[#f7f4ff] p-3.5 dark:border-violet-800/40 dark:bg-violet-950/30">
            <p className="text-xs text-muted-foreground">
              {locale === "fr" ? "Filleuls inscrits" : "Referred users"}
            </p>
            <p className="mt-1 text-xl font-extrabold">{referralCount}</p>
          </div>
          <div className="rounded-xl border border-violet-200/80 bg-[#f7f4ff] p-3.5 dark:border-violet-800/40 dark:bg-violet-950/30">
            <p className="text-xs text-muted-foreground">
              {locale === "fr" ? "Gains de parrainage" : "Referral earnings"}
            </p>
            <p className="mt-1 text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
              {formatMoney(totalCommissions, currency)}
            </p>
          </div>
        </div>

        {referralUrl ? (
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">
              {locale === "fr" ? "Votre lien de parrainage" : "Your referral link"}
            </p>
            <div className="flex gap-2">
              <Input readOnly value={referralUrl} className="font-mono text-xs" />
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={handleCopy}
                aria-label={locale === "fr" ? "Copier le lien" : "Copy link"}
              >
                {copied ? (
                  <Check className="size-4 text-emerald-600" />
                ) : (
                  <Copy className="size-4" />
                )}
              </Button>
            </div>
            <Button
              type="button"
              onClick={handleShare}
              className="mt-1 h-11 w-full gap-2 rounded-xl bg-violet-600 text-white hover:bg-violet-700"
            >
              <Share2 className="size-4" />
              {copied
                ? locale === "fr"
                  ? "Lien copié !"
                  : "Link copied!"
                : locale === "fr"
                  ? "Partager mon lien"
                  : "Share my link"}
            </Button>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            {locale === "fr"
              ? "Connectez-vous pour obtenir votre lien de parrainage."
              : "Sign in to access your personal referral link."}
          </p>
        )}
      </div>
    </Dialog>
  );
}
