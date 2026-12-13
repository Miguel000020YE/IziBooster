"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Globe,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Rocket,
  ShieldCheck,
  Sparkles,
  Tag,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import { MobileBottomNav } from "@/components/mobile-bottom-nav";
import { useAppPreferences } from "@/components/providers/app-preferences";
import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";

interface NavbarProps {
  userEmail?: string | null;
  balanceXof?: number;
  balanceUsd?: number;
  isAdmin?: boolean;
}

export function Navbar({
  userEmail,
  balanceXof = 0,
  balanceUsd = 0,
  isAdmin = false,
}: NavbarProps) {
  const router = useRouter();
  const { currency, setCurrency, locale, setLocale } = useAppPreferences();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);
  const displayBalance = currency === "USD" ? balanceUsd : balanceXof;

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      setMobileOpen(false);
      router.push("/connexion");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  const navLinks = [
    {
      href: "/#commander",
      label: locale === "fr" ? "Commander" : "Order",
      icon: Zap,
    },
    {
      href: "/tarifs",
      label: locale === "fr" ? "Tarifs" : "Pricing",
      icon: Tag,
    },
    {
      href: "/services/tiktok/acheter-followers-tiktok",
      label: locale === "fr" ? "Services" : "Services",
      icon: Sparkles,
    },
    {
      href: "/dashboard",
      label: locale === "fr" ? "Tableau de bord" : "Dashboard",
      icon: LayoutDashboard,
    },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-violet-200/70 bg-white/90 backdrop-blur-xl shadow-[0_4px_20px_-10px_rgba(124,58,237,0.12)]">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <Link href="/" className="group flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-xl bg-violet-600 text-white shadow-sm shadow-violet-600/30 transition-transform duration-150 group-hover:scale-105">
            <Rocket className="size-4.5" />
          </div>
          <div className="flex items-center">
            <span className="text-base font-extrabold leading-none tracking-tight text-[#120d26] sm:text-lg">
              Izi<span className="text-violet-600">Booster</span>
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 whitespace-nowrap text-sm font-medium text-[#5b5478] lg:flex">
          {navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="transition-colors hover:text-violet-700"
            >
              {item.label}
            </Link>
          ))}
          {isAdmin && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 rounded-full border border-violet-300 bg-violet-50 px-2.5 py-0.5 text-xs font-semibold text-violet-700 transition-colors hover:bg-violet-100"
            >
              <ShieldCheck className="size-3.5 text-violet-600" />
              Admin
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {isAdmin && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 rounded-full border border-violet-300 bg-violet-50 px-2.5 py-1.5 text-xs font-semibold text-violet-700 transition-colors hover:bg-violet-100 lg:hidden"
              title="Accéder au panel Admin"
              aria-label="Accéder au panel Admin"
            >
              <ShieldCheck className="size-3.5 text-violet-600" />
              <span className="hidden sm:inline">Admin</span>
            </Link>
          )}

          <div className="flex items-center rounded-full border border-violet-200 bg-[#f5f2ff] p-0.5 text-[11px] font-semibold sm:text-xs">
            <button
              type="button"
              onClick={() => setCurrency("XOF")}
              className={`cursor-pointer rounded-full px-2.5 py-1 transition-all ${
                currency === "XOF"
                  ? "bg-violet-600 text-white shadow-xs"
                  : "text-[#625b7a] hover:text-violet-700"
              }`}
            >
              FCFA
            </button>
            <button
              type="button"
              onClick={() => setCurrency("USD")}
              className={`cursor-pointer rounded-full px-2.5 py-1 transition-all ${
                currency === "USD"
                  ? "bg-violet-600 text-white shadow-xs"
                  : "text-[#625b7a] hover:text-violet-700"
              }`}
            >
              USD
            </button>
          </div>

          <button
            type="button"
            onClick={() => setLocale(locale === "fr" ? "en" : "fr")}
            className="hidden cursor-pointer rounded-full border border-violet-200 bg-white px-2.5 py-1.5 text-xs font-semibold uppercase text-[#4b4466] transition-colors hover:border-violet-400 hover:text-violet-700 sm:inline-flex"
            title="Changer de langue"
          >
            {locale}
          </button>

          {userEmail ? (
            <>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#120d26] shadow-xs transition-all hover:border-violet-400 hover:bg-violet-50/50 sm:gap-2"
              >
                <Wallet className="size-3.5 text-emerald-600" />
                <span>{formatMoney(displayBalance, currency)}</span>
                <Badge className="hidden border-violet-200 bg-violet-50 text-violet-700 sm:inline-flex">
                  <LayoutDashboard className="mr-1 size-3" />
                  Compte
                </Badge>
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                title={locale === "fr" ? "Se déconnecter" : "Sign out"}
                aria-label={locale === "fr" ? "Se déconnecter" : "Sign out"}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-violet-200 bg-white px-2.5 text-xs font-semibold text-[#5b5478] transition-colors hover:border-destructive/40 hover:bg-destructive/5 hover:text-destructive disabled:opacity-50 sm:px-3"
              >
                <LogOut className="size-3.5" />
                <span className="hidden sm:inline">
                  {locale === "fr" ? "Déconnexion" : "Sign out"}
                </span>
              </button>
            </>
          ) : (
            <Link
              href="/connexion"
              className="btn-shimmer inline-flex h-9 items-center gap-1.5 rounded-full bg-violet-600 px-3.5 text-xs font-semibold text-white shadow-sm shadow-violet-600/25 transition-all hover:bg-violet-700 sm:px-4"
            >
              <LogIn className="size-3.5" />
              <span className="hidden xs:inline sm:inline">
                {locale === "fr" ? "Connexion" : "Sign in"}
              </span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex size-9 items-center justify-center rounded-full border border-violet-200 bg-white text-[#3b2678] transition-colors hover:border-violet-400 hover:bg-violet-50 lg:hidden"
            aria-label={mobileOpen ? "Fermer le menu" : "Ouvrir le menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      {/* Barre de navigation rapide mobile placée en haut sous l'en-tête */}
      <MobileBottomNav />

      {/* Menu mobile déroulant */}
      {mobileOpen && (
        <div className="border-t border-violet-100 bg-white/95 px-4 py-4 backdrop-blur-xl lg:hidden">
          <nav className="grid gap-1.5">
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-[#120d26] transition-colors hover:bg-violet-50 hover:text-violet-700"
                >
                  <Icon className="size-4 text-violet-600" />
                  {item.label}
                </Link>
              );
            })}
            {isAdmin && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 rounded-xl border border-violet-200 bg-violet-50 px-3 py-2.5 text-sm font-semibold text-violet-800"
              >
                <ShieldCheck className="size-4 text-violet-600" />
                Panel Admin
              </Link>
            )}
            <button
              type="button"
              onClick={() => {
                setLocale(locale === "fr" ? "en" : "fr");
                setMobileOpen(false);
              }}
              className="flex items-center justify-between rounded-xl border border-violet-200 bg-[#faf8ff] px-3 py-2 text-xs font-semibold text-[#3b2678] sm:hidden"
            >
              <span className="inline-flex items-center gap-2">
                <Globe className="size-3.5 text-violet-600" />
                {locale === "fr" ? "Langue" : "Language"}
              </span>
              <span className="uppercase">{locale === "fr" ? "Français" : "English"}</span>
            </button>
            {userEmail && (
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-destructive/20 bg-destructive/5 px-3 py-2.5 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"
              >
                <LogOut className="size-4" />
                {locale === "fr" ? "Déconnexion" : "Sign out"}
              </button>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
