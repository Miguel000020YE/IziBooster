"use client";

import Link from "next/link";
import { LayoutDashboard, LogIn, Rocket, ShieldCheck, Wallet } from "lucide-react";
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
  const displayBalance = currency === "USD" ? balanceUsd : balanceXof;

  return (
    <header className="sticky top-0 z-40 border-b border-violet-500/20 bg-[#070510]/80 backdrop-blur-xl shadow-[0_8px_30px_rgba(0,0,0,0.45)]">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="group flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-xl border border-violet-400/40 bg-gradient-to-br from-violet-500 via-violet-600 to-purple-800 text-white shadow-[0_4px_0_0_#4c1d95,0_8px_20px_-4px_rgba(139,92,246,0.65)] transition-transform duration-200 group-hover:-translate-y-0.5">
            <Rocket className="size-5" />
          </div>
          <div className="flex flex-col">
            <span className="bg-gradient-to-r from-white to-violet-200 bg-clip-text text-base font-bold leading-none tracking-tight text-transparent sm:text-lg">
              IziBooster
            </span>
            <span className="text-[11px] text-violet-300/70">
              {locale === "fr" ? "SMM Panel Afrique" : "West Africa SMM"}
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-5 whitespace-nowrap text-sm font-medium text-muted-foreground lg:flex">
          <Link href="/#commander" className="transition-colors hover:text-violet-300">
            {locale === "fr" ? "Commander" : "Order"}
          </Link>
          <Link href="/tarifs" className="transition-colors hover:text-violet-300">
            {locale === "fr" ? "Tarifs" : "Pricing"}
          </Link>
          <Link
            href="/services/tiktok/acheter-followers-tiktok"
            className="transition-colors hover:text-violet-300"
          >
            {locale === "fr" ? "Services SEO" : "Services"}
          </Link>
          <Link href="/dashboard" className="transition-colors hover:text-violet-300">
            {locale === "fr" ? "Tableau de bord" : "Dashboard"}
          </Link>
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

        <div className="flex items-center gap-2">
          {isAdmin && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 rounded-xl border border-violet-500/40 bg-violet-500/15 px-2.5 py-1.5 text-xs font-semibold text-violet-200 transition-all hover:bg-violet-500/25 lg:hidden"
              title="Accéder au panel Admin"
              aria-label="Accéder au panel Admin"
            >
              <ShieldCheck className="size-3.5 text-violet-400" />
              <span className="hidden sm:inline">Admin</span>
            </Link>
          )}
          <div className="flex items-center rounded-xl border border-violet-500/25 bg-[#120e24] p-0.5 text-xs font-semibold shadow-inner">
            <button
              type="button"
              onClick={() => setCurrency("XOF")}
              className={`cursor-pointer rounded-lg px-2.5 py-1 transition-all ${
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
              className={`cursor-pointer rounded-lg px-2.5 py-1 transition-all ${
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
              className="inline-flex items-center gap-2 rounded-xl border border-violet-400/35 bg-[#15102a] px-3 py-1.5 text-xs font-semibold text-violet-100 shadow-[0_3px_0_0_#2e1b5b,0_8px_18px_-6px_rgba(139,92,246,0.45)] transition-all hover:-translate-y-0.5 hover:border-violet-400/70 active:translate-y-0.5"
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
              className="btn-shimmer inline-flex h-9 items-center gap-1.5 rounded-xl border border-violet-400/40 bg-gradient-to-b from-violet-500 to-purple-700 px-3.5 text-xs font-semibold text-white shadow-[0_4px_0_0_#4c1d95,0_10px_22px_-6px_rgba(139,92,246,0.6)] transition-all hover:-translate-y-0.5 active:translate-y-[2px] active:shadow-[0_1px_0_0_#4c1d95]"
            >
              <LogIn className="size-3.5" />
              {locale === "fr" ? "Connexion" : "Sign in"}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
