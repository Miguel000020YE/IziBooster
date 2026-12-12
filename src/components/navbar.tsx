"use client";

import * as React from "react";
import Link from "next/link";
import {
  Globe,
  LayoutDashboard,
  LogIn,
  Menu,
  Rocket,
  ShieldCheck,
  Sparkles,
  Tag,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import { useAppPreferences } from "@/components/providers/app-preferences";
import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/lib/format";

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
  const { currency, setCurrency, locale, setLocale } = useAppPreferences();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const displayBalance = currency === "USD" ? balanceUsd : balanceXof;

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
    <header className="sticky top-0 z-40 border-b border-violet-500/20 bg-[#070510]/85 backdrop-blur-xl shadow-[0_8px_30px_rgba(0,0,0,0.5)]">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <Link href="/" className="group flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-xl border border-violet-400/40 bg-gradient-to-br from-violet-500 via-violet-600 to-purple-800 text-white shadow-[0_4px_0_0_#4c1d95,0_8px_20px_-4px_rgba(139,92,246,0.65)] transition-transform duration-200 group-hover:-translate-y-0.5">
            <Rocket className="size-5" />
          </div>
          <div className="flex flex-col">
            <span className="bg-gradient-to-r from-white to-violet-200 bg-clip-text text-base font-bold leading-none tracking-tight text-transparent sm:text-lg">
              IziBooster
            </span>
            <span className="text-[11px] text-violet-300/75">
              {locale === "fr" ? "SMM Panel Afrique" : "West Africa SMM"}
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-5 whitespace-nowrap text-sm font-medium text-muted-foreground lg:flex">
          {navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="transition-colors hover:text-violet-300"
            >
              {item.label}
            </Link>
          ))}
          {isAdmin && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 rounded-full border border-violet-500/40 bg-violet-500/15 px-2.5 py-0.5 text-xs font-semibold text-violet-200 transition-all hover:bg-violet-500/25"
            >
              <ShieldCheck className="size-3.5 text-violet-400" />
              Admin
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {isAdmin && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 rounded-xl border border-violet-500/40 bg-violet-500/15 px-2 py-1.5 text-xs font-semibold text-violet-200 transition-all hover:bg-violet-500/25 lg:hidden"
              title="Accéder au panel Admin"
              aria-label="Accéder au panel Admin"
            >
              <ShieldCheck className="size-3.5 text-violet-400" />
              <span className="hidden sm:inline">Admin</span>
            </Link>
          )}

          <div className="flex items-center rounded-xl border border-violet-500/25 bg-[#120e24] p-0.5 text-[11px] font-semibold shadow-inner sm:text-xs">
            <button
              type="button"
              onClick={() => setCurrency("XOF")}
              className={`cursor-pointer rounded-lg px-2 py-1 transition-all sm:px-2.5 ${
                currency === "XOF"
                  ? "bg-gradient-to-b from-violet-500 to-purple-700 text-white shadow-[0_2px_10px_rgba(139,92,246,0.5)]"
                  : "text-muted-foreground hover:text-violet-200"
              }`}
            >
              FCFA
            </button>
            <button
              type="button"
              onClick={() => setCurrency("USD")}
              className={`cursor-pointer rounded-lg px-2 py-1 transition-all sm:px-2.5 ${
                currency === "USD"
                  ? "bg-gradient-to-b from-violet-500 to-purple-700 text-white shadow-[0_2px_10px_rgba(139,92,246,0.5)]"
                  : "text-muted-foreground hover:text-violet-200"
              }`}
            >
              USD
            </button>
          </div>

          <button
            type="button"
            onClick={() => setLocale(locale === "fr" ? "en" : "fr")}
            className="hidden cursor-pointer rounded-xl border border-violet-500/25 bg-[#120e24] px-2.5 py-1.5 text-xs font-semibold uppercase text-violet-200 transition-all hover:-translate-y-0.5 hover:border-violet-400/60 sm:inline-flex"
            title="Changer de langue"
          >
            {locale}
          </button>

          {userEmail ? (
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl border border-violet-400/35 bg-[#15102a] px-2.5 py-1.5 text-xs font-semibold text-violet-100 shadow-[0_3px_0_0_#2e1b5b,0_8px_18px_-6px_rgba(139,92,246,0.45)] transition-all hover:-translate-y-0.5 hover:border-violet-400/70 active:translate-y-0.5 sm:gap-2 sm:px-3"
            >
              <Wallet className="size-3.5 text-emerald-400" />
              <span>{formatMoney(displayBalance, currency)}</span>
              <Badge className="hidden border-violet-400/40 bg-violet-500/20 text-violet-200 sm:inline-flex">
                <LayoutDashboard className="mr-1 size-3" />
                Compte
              </Badge>
            </Link>
          ) : (
            <Link
              href="/connexion"
              className="btn-shimmer inline-flex h-9 items-center gap-1.5 rounded-xl border border-violet-400/40 bg-gradient-to-b from-violet-500 to-purple-700 px-3 text-xs font-semibold text-white shadow-[0_4px_0_0_#4c1d95,0_10px_22px_-6px_rgba(139,92,246,0.6)] transition-all hover:-translate-y-0.5 active:translate-y-[2px] active:shadow-[0_1px_0_0_#4c1d95] sm:px-3.5"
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
            className="inline-flex size-9 items-center justify-center rounded-xl border border-violet-500/25 bg-[#120e24] text-violet-200 transition-colors hover:border-violet-400/60 lg:hidden"
            aria-label={mobileOpen ? "Fermer le menu" : "Ouvrir le menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      {/* Menu mobile déroulant */}
      {mobileOpen && (
        <div className="border-t border-violet-500/20 bg-[#090614]/95 px-4 py-4 backdrop-blur-xl lg:hidden">
          <nav className="grid gap-1.5">
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl border border-transparent px-3 py-2.5 text-sm font-medium text-violet-100/90 transition-colors hover:border-violet-500/30 hover:bg-violet-500/10"
                >
                  <Icon className="size-4 text-violet-400" />
                  {item.label}
                </Link>
              );
            })}
            {isAdmin && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 rounded-xl border border-violet-500/35 bg-violet-500/15 px-3 py-2.5 text-sm font-semibold text-violet-200"
              >
                <ShieldCheck className="size-4 text-violet-400" />
                Panel Admin
              </Link>
            )}
            <button
              type="button"
              onClick={() => {
                setLocale(locale === "fr" ? "en" : "fr");
                setMobileOpen(false);
              }}
              className="flex items-center justify-between rounded-xl border border-violet-500/20 bg-[#120e24] px-3 py-2 text-xs font-semibold text-violet-200 sm:hidden"
            >
              <span className="inline-flex items-center gap-2">
                <Globe className="size-3.5 text-violet-400" />
                {locale === "fr" ? "Langue" : "Language"}
              </span>
              <span className="uppercase">{locale === "fr" ? "Français" : "English"}</span>
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
