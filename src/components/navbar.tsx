"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Globe,
  List,
  LogIn,
  LogOut,
  Menu,
  Rocket,
  ShieldCheck,
  SlidersHorizontal,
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
  isAuthenticated?: boolean;
  userEmail?: string | null;
  balanceXof?: number;
  balanceUsd?: number;
  isAdmin?: boolean;
}

export function Navbar({
  isAuthenticated = false,
  userEmail,
  balanceXof = 0,
  balanceUsd = 0,
  isAdmin = false,
}: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { currency, locale, setLocale } = useAppPreferences();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);
  const displayBalance = currency === "USD" ? balanceUsd : balanceXof;

  React.useEffect(() => {
    if (!mobileOpen) {
      document.body.style.overflow = "";
      return;
    }
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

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
      href: "/",
      match: "/",
      label: locale === "fr" ? "Commander" : "Order",
      icon: Zap,
    },
    {
      href: "/orders",
      match: "/orders",
      label: locale === "fr" ? "Mes commandes" : "My orders",
      icon: List,
    },
    {
      href: "/wallet",
      match: "/wallet",
      label: locale === "fr" ? "Portefeuille" : "Wallet",
      icon: Wallet,
    },
    {
      href: "/tarifs",
      match: "/tarifs",
      label: locale === "fr" ? "Tarifs" : "Pricing",
      icon: Tag,
    },
    {
      href: "/more",
      match: "/more",
      label: locale === "fr" ? "Plus" : "More",
      icon: SlidersHorizontal,
    },
  ];

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-violet-200/80 bg-white/95 backdrop-blur-xl shadow-[0_6px_24px_-12px_rgba(124,58,237,0.16)] dark:border-violet-900/50 dark:bg-[#161126]/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" className="group flex shrink-0 items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-violet-600 text-white shadow-sm shadow-violet-600/30 transition-transform duration-150 group-hover:scale-105">
              <Rocket className="size-4.5" />
            </div>
            <div className="flex items-center">
              <span className="text-base font-extrabold leading-none tracking-tight text-[#120d26] dark:text-white sm:text-lg">
                Izi<span className="text-violet-600 dark:text-violet-400">Booster</span>
              </span>
            </div>
          </Link>

          {/* Barre de navigation desktop enrichie avec icônes et état actif */}
          <nav
            aria-label="Navigation principale"
            className="hidden items-center gap-1 rounded-full border border-violet-200/80 bg-[#f7f4ff] p-1 whitespace-nowrap lg:flex dark:border-violet-900/50 dark:bg-[#221b38]"
          >
            {navLinks.map((item) => {
              const Icon = item.icon;
              const active =
                item.match === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.match);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-all ${
                    active
                      ? "bg-violet-600 text-white shadow-sm shadow-violet-600/25"
                      : "text-[#4b4466] hover:bg-white hover:text-violet-700 hover:shadow-xs dark:text-[#c7bfe3] dark:hover:bg-[#2d2447] dark:hover:text-white"
                  }`}
                >
                  <Icon
                    className={`size-3.5 ${
                      active ? "text-white" : "text-violet-600 dark:text-violet-400"
                    }`}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            {isAdmin && (
              <Link
                href="/admin"
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-all ${
                  pathname.startsWith("/admin")
                    ? "bg-violet-700 text-white shadow-sm"
                    : "text-violet-700 hover:bg-white hover:shadow-xs dark:text-violet-300 dark:hover:bg-[#2d2447]"
                }`}
              >
                <ShieldCheck className="size-3.5" />
                Admin
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-2">
            {isAdmin && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1 rounded-full border border-violet-300 bg-violet-50 px-2.5 py-1.5 text-xs font-semibold text-violet-700 transition-colors hover:bg-violet-100 lg:hidden dark:border-violet-700/60 dark:bg-violet-950/60 dark:text-violet-200"
                title="Accéder au panel Admin"
                aria-label="Accéder au panel Admin"
              >
                <ShieldCheck className="size-3.5 text-violet-600 dark:text-violet-300" />
                <span className="hidden sm:inline">Admin</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setLocale(locale === "fr" ? "en" : "fr")}
              className="hidden cursor-pointer items-center gap-1 rounded-full border border-violet-200 bg-white px-3 py-1.5 text-xs font-semibold uppercase text-[#4b4466] transition-colors hover:border-violet-400 hover:text-violet-700 sm:inline-flex dark:border-violet-800/60 dark:bg-[#221b38] dark:text-[#c7bfe3]"
              title="Changer de langue"
            >
              <Globe className="size-3.5 text-violet-600 dark:text-violet-400" />
              {locale}
            </button>

            {userEmail ? (
              <>
                <Link
                  href="/wallet"
                  className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#120d26] shadow-xs transition-all hover:border-violet-400 hover:bg-violet-50/50 sm:gap-2 dark:border-violet-800/60 dark:bg-[#221b38] dark:text-white dark:hover:bg-[#2d2447]"
                >
                  <Wallet className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>{formatMoney(displayBalance, currency)}</span>
                  <Badge className="hidden border-violet-200 bg-violet-50 text-violet-700 sm:inline-flex dark:border-violet-700/60 dark:bg-violet-950/70 dark:text-violet-200">
                    {locale === "fr" ? "Portefeuille" : "Wallet"}
                  </Badge>
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  title={locale === "fr" ? "Se déconnecter" : "Sign out"}
                  aria-label={locale === "fr" ? "Se déconnecter" : "Sign out"}
                  className="hidden h-9 cursor-pointer items-center gap-1.5 rounded-full border border-violet-200 bg-white px-3 text-xs font-semibold text-[#5b5478] transition-colors hover:border-destructive/40 hover:bg-destructive/5 hover:text-destructive disabled:opacity-50 lg:inline-flex dark:border-violet-800/60 dark:bg-[#221b38] dark:text-[#c7bfe3]"
                >
                  <LogOut className="size-3.5" />
                  <span>{locale === "fr" ? "Déconnexion" : "Sign out"}</span>
                </button>
              </>
            ) : (
              <Link
                href="/connexion"
                className="btn-shimmer inline-flex h-9 items-center gap-1.5 rounded-full bg-violet-600 px-3.5 text-xs font-semibold text-white shadow-sm shadow-violet-600/25 transition-all hover:bg-violet-700 sm:px-4"
              >
                <LogIn className="size-3.5" />
                <span>{locale === "fr" ? "Connexion" : "Sign in"}</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-violet-200 bg-white text-[#3b2678] transition-colors hover:border-violet-400 hover:bg-violet-50 lg:hidden dark:border-violet-800/60 dark:bg-[#221b38] dark:text-violet-200"
              aria-label={mobileOpen ? "Fermer le menu" : "Ouvrir le menu"}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Barre de navigation fixe en bas sur mobile (réservée aux utilisateurs connectés) */}
      {(isAuthenticated || Boolean(userEmail)) && (
        <MobileBottomNav onNavigate={() => setMobileOpen(false)} />
      )}

      {/* Fond flouté bloquant le reste du site tant que le menu mobile est ouvert */}
      {mobileOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-x-0 top-16 bottom-0 z-40 bg-[#120d26]/40 backdrop-blur-md lg:hidden"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Menu de navigation mobile"
            className="fixed inset-x-0 top-16 z-50 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-violet-200 bg-white px-4 py-4 shadow-xl lg:hidden dark:border-violet-900/50 dark:bg-[#161126]"
          >
            <nav className="grid gap-1.5">
              {navLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-[#120d26] transition-colors hover:bg-violet-50 hover:text-violet-700 dark:text-white dark:hover:bg-[#221b38]"
                  >
                    <Icon className="size-4 text-violet-600 dark:text-violet-400" />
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
                className="flex cursor-pointer items-center justify-between rounded-xl border border-violet-200 bg-[#faf8ff] px-3 py-2.5 text-xs font-semibold text-[#3b2678] sm:hidden"
              >
                <span className="inline-flex items-center gap-2">
                  <Globe className="size-3.5 text-violet-600" />
                  {locale === "fr" ? "Langue" : "Language"}
                </span>
                <span className="uppercase">
                  {locale === "fr" ? "Français" : "English"}
                </span>
              </button>
              {userEmail && (
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="mt-1 flex cursor-pointer items-center gap-2.5 rounded-xl border border-destructive/25 bg-destructive/5 px-3 py-2.5 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"
                >
                  <LogOut className="size-4" />
                  {locale === "fr" ? "Déconnexion" : "Sign out"}
                </button>
              )}
            </nav>
          </div>
        </>
      )}
    </>
  );
}
