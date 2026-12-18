"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronDown,
  ChevronRight,
  FileText,
  Gift,
  HelpCircle,
  Loader2,
  LogIn,
  LogOut,
  Mail,
  MessageSquare,
  Monitor,
  Moon,
  Sun,
  User,
  Wallet,
} from "lucide-react";
import { SignOutConfirmDialog } from "@/components/auth/sign-out-confirm-dialog";
import { ContactForm } from "@/components/contact/contact-form";
import { FAQS } from "@/components/faq-accordion";
import { useAppPreferences } from "@/components/providers/app-preferences";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ReferralModal } from "@/components/wallet/referral-modal";
import { formatMoney } from "@/lib/format";
import {
  COUNTRIES,
  countryCodeToFlagEmoji,
  detectCountryFromBrowser,
  getCountryDisplayName,
} from "@/lib/geo/country";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/types/database";

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
type TicketRow = Database["public"]["Tables"]["support_tickets"]["Row"];

interface MorePageClientProps {
  profile: ProfileRow | null;
  userEmail: string | null;
  referralCount: number;
  totalCommissions: number;
  tickets: TicketRow[];
  detectedCountryCode: string | null;
}

const COUNTRY_STORAGE_KEY = "izibooster_country_override";
const COUNTRY_EVENT = "izibooster:country-change";

function subscribeCountry(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(COUNTRY_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(COUNTRY_EVENT, callback);
  };
}

function subscribeNoop() {
  return () => {};
}

function getCountryOverrideSnapshot(): string | null {
  try {
    const saved = localStorage.getItem(COUNTRY_STORAGE_KEY);
    if (saved && /^[A-Za-z]{2}$/.test(saved)) {
      return saved.toUpperCase();
    }
  } catch {
    // ignore
  }
  return null;
}

function buildUsernameHandle(
  fullName?: string | null,
  email?: string | null
): string {
  const source =
    fullName?.trim() || email?.split("@")[0]?.trim() || "utilisateur";
  const normalized = source
    .replace(/^@+/, "")
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "");
  return `@${normalized || "utilisateur"}`;
}

export function MorePageClient({
  profile,
  userEmail,
  referralCount,
  totalCommissions,
  tickets,
  detectedCountryCode,
}: MorePageClientProps) {
  const router = useRouter();
  const { currency, setCurrency, locale, setLocale, theme, setTheme } =
    useAppPreferences();

  const countryOverride = React.useSyncExternalStore<string | null>(
    subscribeCountry,
    getCountryOverrideSnapshot,
    () => null
  );
  const browserCountry = React.useSyncExternalStore<string | null>(
    subscribeNoop,
    detectCountryFromBrowser,
    () => null
  );

  const [accountOpen, setAccountOpen] = React.useState(false);
  const [countryOpen, setCountryOpen] = React.useState(false);
  const [referralOpen, setReferralOpen] = React.useState(false);
  const [legalOpen, setLegalOpen] = React.useState(false);
  const [supportOpen, setSupportOpen] = React.useState(false);
  const [faqOpen, setFaqOpen] = React.useState(false);
  const [openFaqIdx, setOpenFaqIdx] = React.useState<number | null>(0);
  const [signOutConfirmOpen, setSignOutConfirmOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);

  // État formulaire support
  const [ticketSubject, setTicketSubject] = React.useState("");
  const [ticketOrderIds, setTicketOrderIds] = React.useState("");
  const [ticketMessage, setTicketMessage] = React.useState("");
  const [ticketSubmitting, setTicketSubmitting] = React.useState(false);
  const [ticketFeedback, setTicketFeedback] = React.useState<string | null>(
    null
  );

  const effectiveCountryCode =
    countryOverride || detectedCountryCode || browserCountry || "BJ";
  const countryName = getCountryDisplayName(effectiveCountryCode, locale);
  const countryFlag = countryCodeToFlagEmoji(effectiveCountryCode);

  const displayEmail = profile?.email || userEmail || "";
  const usernameHandle = buildUsernameHandle(profile?.full_name, displayEmail);
  const avatarInitial = (
    profile?.full_name?.trim()?.[0] ||
    displayEmail?.[0] ||
    "I"
  ).toUpperCase();

  function handleSelectCountry(code: string | null) {
    try {
      if (code) {
        localStorage.setItem(COUNTRY_STORAGE_KEY, code);
      } else {
        localStorage.removeItem(COUNTRY_STORAGE_KEY);
      }
      window.dispatchEvent(new Event(COUNTRY_EVENT));
    } catch {
      // ignore
    }
    setCountryOpen(false);
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/connexion");
      router.refresh();
    } finally {
      setSigningOut(false);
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
        setTicketFeedback(
          data.error ||
            (locale === "fr"
              ? "Erreur lors de l'envoi."
              : "Failed to send ticket.")
        );
        return;
      }
      setTicketSubject("");
      setTicketOrderIds("");
      setTicketMessage("");
      setTicketFeedback(
        locale === "fr"
          ? "Ticket envoyé avec succès ! Notre équipe vous répond rapidement."
          : "Ticket submitted successfully! Our team will reply shortly."
      );
      router.refresh();
    } finally {
      setTicketSubmitting(false);
    }
  }

  const iconBoxClass =
    "flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#f7f4ff] text-[#4b4466] dark:bg-white/10 dark:text-violet-200";
  const rowClass =
    "flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-violet-50/50 dark:hover:bg-white/5";
  const cardGroupClass =
    "divide-y divide-violet-100 overflow-hidden rounded-2xl border border-violet-200/70 bg-white shadow-xs dark:divide-white/10 dark:border-violet-800/40 dark:bg-card";

  return (
    <div className="space-y-4">
      {/* En-tête utilisateur tout en haut */}
      {displayEmail ? (
        <div className="flex items-center gap-3.5 px-1 py-1">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-violet-100 text-lg font-extrabold text-violet-700 dark:bg-violet-950/70 dark:text-violet-200">
            {avatarInitial}
          </div>
          <div className="min-w-0">
            <p className="truncate text-base font-extrabold tracking-tight text-[#120d26] dark:text-foreground">
              {usernameHandle}
            </p>
            <p className="truncate text-xs text-[#625b7a] dark:text-muted-foreground">
              {displayEmail}
            </p>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-violet-200/70 bg-white px-4 py-3.5 shadow-xs dark:border-violet-800/40 dark:bg-card">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-violet-100 text-sm font-extrabold text-violet-700 dark:bg-violet-950/70 dark:text-violet-200">
              I
            </div>
            <div>
              <p className="text-sm font-bold text-[#120d26] dark:text-foreground">
                {locale === "fr" ? "Mode visiteur" : "Guest mode"}
              </p>
              <p className="text-xs text-[#625b7a] dark:text-muted-foreground">
                {locale === "fr"
                  ? "Connectez-vous pour accéder à votre compte"
                  : "Sign in to access your account"}
              </p>
            </div>
          </div>
          <Link
            href="/connexion"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 text-xs font-semibold text-white hover:bg-violet-700"
          >
            <LogIn className="size-3.5" />
            {locale === "fr" ? "Connexion" : "Sign in"}
          </Link>
        </div>
      )}

      {/* Groupe 1 : Compte, Pays (géolocalisé), Inviter des amis, Gains de parrainage */}
      <section className={cardGroupClass}>
        <button
          type="button"
          onClick={() => setAccountOpen(true)}
          className={rowClass}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className={iconBoxClass}>
              <User className="size-4.5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#120d26] dark:text-foreground">
                {locale === "fr" ? "Compte" : "Account"}
              </p>
              <p className="truncate text-xs text-[#625b7a] dark:text-muted-foreground">
                {displayEmail
                  ? `${usernameHandle} · ${displayEmail}`
                  : locale === "fr"
                    ? "Nom d'utilisateur, e-mail"
                    : "Username, e-mail"}
              </p>
            </div>
          </div>
          <ChevronRight className="size-4 shrink-0 text-[#8c85a6]" />
        </button>

        <div className="flex items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#f7f4ff] text-lg leading-none dark:bg-white/10">
              <span aria-hidden="true">{countryFlag}</span>
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#120d26] dark:text-foreground">
                {countryName}
              </p>
              <p className="truncate text-xs text-[#625b7a] dark:text-muted-foreground">
                {locale === "fr"
                  ? `Pays et devise · ${currency === "USD" ? "USD" : "FCFA"}`
                  : `Country & currency · ${currency === "USD" ? "USD" : "FCFA"}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCountryOpen(true)}
            className="shrink-0 cursor-pointer rounded-xl bg-[#f5f2ff] px-3 py-1.5 text-xs font-semibold text-[#120d26] transition-colors hover:bg-violet-100 dark:bg-white/10 dark:text-foreground dark:hover:bg-white/15"
          >
            {locale === "fr" ? "Changer" : "Change"}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setReferralOpen(true)}
          className={rowClass}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className={iconBoxClass}>
              <Gift className="size-4.5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#120d26] dark:text-foreground">
                {locale === "fr" ? "Inviter des amis" : "Invite friends"}
              </p>
              <p className="truncate text-xs text-[#625b7a] dark:text-muted-foreground">
                {locale === "fr"
                  ? "Gagnez quand vos amis rechargent"
                  : "Earn when your friends top up"}
              </p>
            </div>
          </div>
          <ChevronRight className="size-4 shrink-0 text-[#8c85a6]" />
        </button>

        <button
          type="button"
          onClick={() => setReferralOpen(true)}
          className={rowClass}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className={iconBoxClass}>
              <Wallet className="size-4.5" />
            </div>
            <p className="truncate text-sm font-bold text-[#120d26] dark:text-foreground">
              {locale === "fr" ? "Gains de parrainage" : "Referral earnings"}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <span className="text-xs font-semibold text-[#4b4466] dark:text-muted-foreground">
              {formatMoney(totalCommissions, currency)}
            </span>
            <ChevronRight className="size-4 text-[#8c85a6]" />
          </div>
        </button>
      </section>

      {/* Groupe 2 : Conditions et politiques uniquement */}
      <section className={cardGroupClass}>
        <button
          type="button"
          onClick={() => setLegalOpen(true)}
          className={rowClass}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className={iconBoxClass}>
              <FileText className="size-4.5" />
            </div>
            <p className="truncate text-sm font-bold text-[#120d26] dark:text-foreground">
              {locale === "fr"
                ? "Conditions et politiques"
                : "Terms & policies"}
            </p>
          </div>
          <ChevronRight className="size-4 shrink-0 text-[#8c85a6]" />
        </button>
      </section>

      {/* Groupe 3 : Contacter, Aide et support, Questions fréquentes */}
      <section className={cardGroupClass}>
        <Link href="/contact" className={rowClass}>
          <div className="flex min-w-0 items-center gap-3">
            <div className={iconBoxClass}>
              <Mail className="size-4.5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#120d26] dark:text-foreground">
                {locale === "fr" ? "Contacter l'équipe" : "Contact us"}
              </p>
              <p className="truncate text-xs text-[#625b7a] dark:text-muted-foreground">
                roblonde@izibooster.site
              </p>
            </div>
          </div>
          <ChevronRight className="size-4 shrink-0 text-[#8c85a6]" />
        </Link>

        <button
          type="button"
          onClick={() => setSupportOpen(true)}
          className={rowClass}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className={iconBoxClass}>
              <MessageSquare className="size-4.5" />
            </div>
            <p className="truncate text-sm font-bold text-[#120d26] dark:text-foreground">
              {locale === "fr" ? "Aide et support" : "Help & support"}
            </p>
          </div>
          <ChevronRight className="size-4 shrink-0 text-[#8c85a6]" />
        </button>

        <button
          type="button"
          onClick={() => setFaqOpen(true)}
          className={rowClass}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className={iconBoxClass}>
              <HelpCircle className="size-4.5" />
            </div>
            <p className="truncate text-sm font-bold text-[#120d26] dark:text-foreground">
              {locale === "fr"
                ? "Questions fréquentes"
                : "Frequently asked questions"}
            </p>
          </div>
          <ChevronRight className="size-4 shrink-0 text-[#8c85a6]" />
        </button>
      </section>

      {/* Groupe 4 : Langue & Apparence */}
      <section className="space-y-4 rounded-2xl border border-violet-200/70 bg-white p-4 shadow-xs dark:border-violet-800/40 dark:bg-card">
        <div className="space-y-2">
          <p className="text-xs font-bold text-[#120d26] dark:text-foreground">
            {locale === "fr" ? "Langue" : "Language"}
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            {(
              [
                { id: "en", label: "English" },
                { id: "fr", label: "Français" },
              ] as const
            ).map((opt) => {
              const active = locale === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLocale(opt.id)}
                  className={`flex h-11 cursor-pointer items-center justify-center rounded-xl text-xs font-semibold transition-all ${
                    active
                      ? "border-2 border-violet-600 bg-violet-50/70 text-[#120d26] dark:bg-violet-950/60 dark:text-white"
                      : "border border-violet-200/80 bg-white text-[#4b4466] hover:border-violet-300 dark:border-white/10 dark:bg-background dark:text-muted-foreground"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold text-[#120d26] dark:text-foreground">
            {locale === "fr" ? "Apparence" : "Appearance"}
          </p>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                {
                  id: "system",
                  label: locale === "fr" ? "Automatique" : "Automatic",
                  icon: Monitor,
                },
                {
                  id: "light",
                  label: locale === "fr" ? "Clair" : "Light",
                  icon: Sun,
                },
                {
                  id: "dark",
                  label: locale === "fr" ? "Sombre" : "Dark",
                  icon: Moon,
                },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTheme(opt.id)}
                  className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl px-2 py-2.5 text-[11px] font-semibold transition-all ${
                    active
                      ? "border-2 border-violet-600 bg-violet-50/70 text-[#120d26] dark:bg-violet-950/60 dark:text-white"
                      : "border border-violet-200/80 bg-white text-[#4b4466] hover:border-violet-300 dark:border-white/10 dark:bg-background dark:text-muted-foreground"
                  }`}
                >
                  <Icon className="size-4" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bouton Se déconnecter tout en bas */}
      {displayEmail ? (
        <button
          type="button"
          onClick={() => setSignOutConfirmOpen(true)}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-red-200/70 bg-red-50/90 py-3.5 text-sm font-semibold text-red-600 transition-colors hover:bg-red-100 dark:border-red-900/40 dark:bg-red-950/35 dark:text-red-400 dark:hover:bg-red-950/55"
        >
          <LogOut className="size-4" />
          <span>{locale === "fr" ? "Se déconnecter" : "Sign out"}</span>
        </button>
      ) : null}

      <p className="pb-2 text-center text-[11px] font-medium tracking-wide text-[#8c85a6]">
        © 2026 IZIBOOSTER
      </p>

      {/* Modal Compte : Nom d'utilisateur, e-mail et Se déconnecter */}
      <Dialog open={accountOpen} onOpenChange={setAccountOpen}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="size-5 text-violet-600" />
            {locale === "fr" ? "Mon compte" : "My account"}
          </DialogTitle>
          <DialogDescription>
            {locale === "fr"
              ? "Informations personnelles de votre compte IziBooster."
              : "Personal details of your IziBooster account."}
          </DialogDescription>
        </DialogHeader>

        {displayEmail ? (
          <div className="space-y-4">
            <div className="space-y-3 rounded-xl border border-violet-200/70 bg-[#faf8ff] p-4 dark:border-white/10 dark:bg-background">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {locale === "fr" ? "Nom d'utilisateur" : "Username"}
                </p>
                <p className="mt-0.5 text-sm font-bold text-foreground">
                  {profile?.full_name || usernameHandle}
                </p>
                <p className="text-xs text-muted-foreground">{usernameHandle}</p>
              </div>
              <div className="h-px bg-violet-100 dark:bg-white/10" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  E-mail
                </p>
                <p className="mt-0.5 text-sm font-semibold text-foreground">
                  {displayEmail}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setAccountOpen(false);
                setSignOutConfirmOpen(true);
              }}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 py-3 text-sm font-semibold text-red-600 transition-colors hover:bg-red-100 dark:border-red-900/40 dark:bg-red-950/40 dark:text-red-400"
            >
              <LogOut className="size-4" />
              <span>{locale === "fr" ? "Se déconnecter" : "Sign out"}</span>
            </button>
          </div>
        ) : (
          <Link
            href="/connexion"
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-violet-600 text-sm font-semibold text-white hover:bg-violet-700"
          >
            <LogIn className="size-4" />
            {locale === "fr" ? "Se connecter" : "Sign in"}
          </Link>
        )}
      </Dialog>

      {/* Modal Pays & Devise */}
      <Dialog open={countryOpen} onOpenChange={setCountryOpen}>
        <DialogHeader>
          <DialogTitle>
            {locale === "fr" ? "Pays et devise" : "Country & currency"}
          </DialogTitle>
          <DialogDescription>
            {locale === "fr"
              ? "Votre pays est détecté automatiquement selon votre localisation."
              : "Your country is automatically detected from your location."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-muted-foreground">
              {locale === "fr" ? "Devise d'affichage" : "Display currency"}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(["XOF", "USD"] as const).map((curr) => (
                <button
                  key={curr}
                  type="button"
                  onClick={() => setCurrency(curr)}
                  className={`flex h-10 cursor-pointer items-center justify-center rounded-xl text-xs font-semibold ${
                    currency === curr
                      ? "border-2 border-violet-600 bg-violet-50 text-violet-900 dark:bg-violet-950/60 dark:text-white"
                      : "border border-border bg-background text-muted-foreground"
                  }`}
                >
                  {curr === "XOF" ? "FCFA (XOF)" : "USD ($)"}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-muted-foreground">
                {locale === "fr" ? "Pays" : "Country"}
              </p>
              {countryOverride && (
                <button
                  type="button"
                  onClick={() => handleSelectCountry(null)}
                  className="cursor-pointer text-xs font-semibold text-violet-600 hover:underline"
                >
                  {locale === "fr"
                    ? "Réinitialiser (auto)"
                    : "Reset (auto)"}
                </button>
              )}
            </div>
            <div className="max-h-60 divide-y divide-border overflow-y-auto rounded-xl border border-border">
              {COUNTRIES.map((c) => {
                const selected = effectiveCountryCode === c.code;
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => handleSelectCountry(c.code)}
                    className="flex w-full cursor-pointer items-center justify-between px-3.5 py-2.5 text-left text-sm hover:bg-muted/60"
                  >
                    <span className="flex items-center gap-2.5">
                      <span>{countryCodeToFlagEmoji(c.code)}</span>
                      <span className="font-medium">
                        {locale === "fr" ? c.nameFr : c.nameEn}
                      </span>
                    </span>
                    {selected && <Check className="size-4 text-violet-600" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </Dialog>

      {/* Modal Parrainage */}
      <ReferralModal
        open={referralOpen}
        onOpenChange={setReferralOpen}
        referralCode={profile?.referral_code}
        referralCount={referralCount}
        totalCommissions={totalCommissions}
      />

      {/* Modal Conditions et politiques */}
      <Dialog open={legalOpen} onOpenChange={setLegalOpen}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="size-5 text-violet-600" />
            {locale === "fr" ? "Conditions et politiques" : "Terms & policies"}
          </DialogTitle>
          <DialogDescription>
            {locale === "fr"
              ? "Consultez les documents légaux d'IziBooster."
              : "Review IziBooster legal documents."}
          </DialogDescription>
        </DialogHeader>

        <div className="divide-y divide-border overflow-hidden rounded-xl border border-border">
          {[
            {
              href: "/conditions-utilisation",
              label:
                locale === "fr"
                  ? "Conditions d'utilisation"
                  : "Terms of use",
            },
            {
              href: "/cgu",
              label: locale === "fr" ? "CGU & CGV" : "Terms & conditions",
            },
            {
              href: "/politique-de-confidentialite",
              label:
                locale === "fr"
                  ? "Politique de confidentialité"
                  : "Privacy policy",
            },
            {
              href: "/politique-remboursement",
              label:
                locale === "fr"
                  ? "Politique de remboursement"
                  : "Refund policy",
            },
            {
              href: "/mentions-legales",
              label: locale === "fr" ? "Mentions légales" : "Legal notice",
            },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setLegalOpen(false)}
              className="flex items-center justify-between px-4 py-3 text-sm font-medium hover:bg-muted/50"
            >
              <span>{item.label}</span>
              <ChevronRight className="size-4 text-muted-foreground" />
            </Link>
          ))}
        </div>
      </Dialog>

      {/* Modal Aide et support */}
      <Dialog open={supportOpen} onOpenChange={setSupportOpen}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquare className="size-5 text-violet-600" />
            {locale === "fr" ? "Aide et support" : "Help & support"}
          </DialogTitle>
          <DialogDescription>
            {locale === "fr"
              ? "Envoyez-nous un message ici (ou écrivez à roblonde@izibooster.site)."
              : "Send us a message here (or write to roblonde@izibooster.site)."}
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[65dvh] space-y-4 overflow-y-auto pr-1">
          {displayEmail ? (
            <form onSubmit={handleCreateTicket} className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="more-ticket-subject">
                  {locale === "fr" ? "Sujet" : "Subject"}
                </Label>
                <Input
                  id="more-ticket-subject"
                  required
                  value={ticketSubject}
                  onChange={(e) => setTicketSubject(e.target.value)}
                  placeholder={
                    locale === "fr"
                      ? "Ex: Question sur une commande"
                      : "Ex: Question about an order"
                  }
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="more-ticket-orders">
                  {locale === "fr"
                    ? "ID de commande (optionnel)"
                    : "Order ID (optional)"}
                </Label>
                <Input
                  id="more-ticket-orders"
                  value={ticketOrderIds}
                  onChange={(e) => setTicketOrderIds(e.target.value)}
                  placeholder="Ex: a1b2c3d4"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="more-ticket-message">Message</Label>
                <Textarea
                  id="more-ticket-message"
                  required
                  value={ticketMessage}
                  onChange={(e) => setTicketMessage(e.target.value)}
                  placeholder={
                    locale === "fr"
                      ? "Décrivez votre besoin..."
                      : "Describe your request..."
                  }
                />
              </div>
              {ticketFeedback && (
                <p className="text-xs font-medium text-violet-600 dark:text-violet-300">
                  {ticketFeedback}
                </p>
              )}
              <Button
                type="submit"
                disabled={ticketSubmitting}
                className="w-full"
              >
                {ticketSubmitting && (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                )}
                {locale === "fr" ? "Envoyer le message" : "Send message"}
              </Button>
            </form>
          ) : (
            <ContactForm compact />
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs">
            <a
              href="mailto:roblonde@izibooster.site"
              className="font-semibold text-violet-700 hover:underline dark:text-violet-300"
            >
              roblonde@izibooster.site
            </a>
            <Link
              href="/contact"
              onClick={() => setSupportOpen(false)}
              className="font-semibold text-violet-700 hover:underline dark:text-violet-300"
            >
              {locale === "fr"
                ? "Ouvrir la page Contact →"
                : "Open Contact page →"}
            </Link>
          </div>

          {tickets.length > 0 && (
            <div className="space-y-2 border-t border-border pt-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {locale === "fr" ? "Vos tickets récents" : "Your recent tickets"}
              </p>
              {tickets.map((t) => (
                <div
                  key={t.id}
                  className="space-y-1 rounded-xl border border-border p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{t.subject}</span>
                    <Badge variant="outline">{t.status}</Badge>
                  </div>
                  <p className="text-muted-foreground">{t.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </Dialog>

      {/* Modal Questions fréquentes */}
      <Dialog open={faqOpen} onOpenChange={setFaqOpen}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <HelpCircle className="size-5 text-violet-600" />
            {locale === "fr"
              ? "Questions fréquentes"
              : "Frequently asked questions"}
          </DialogTitle>
          <DialogDescription>
            {locale === "fr"
              ? "Réponses rapides sur les commandes et paiements."
              : "Quick answers about orders and payments."}
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[65dvh] space-y-2 overflow-y-auto pr-1">
          {FAQS.map((item, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div
                key={item.q}
                className="rounded-xl border border-border bg-background"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-3 text-left text-xs font-semibold"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`size-4 shrink-0 text-violet-600 transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-border px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Dialog>

      <SignOutConfirmDialog
        open={signOutConfirmOpen}
        onOpenChange={setSignOutConfirmOpen}
        onConfirm={handleSignOut}
        loading={signingOut}
      />
    </div>
  );
}
