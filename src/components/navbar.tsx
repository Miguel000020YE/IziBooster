"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Check,
  ChevronDown,
  Globe,
  List,
  LogOut,
  Mail,
  Menu,
  Plus,
  Rocket,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import {
  ClientAnnouncementsBanner,
  type PublicAnnouncement,
} from "@/components/announcements/client-announcements-banner";
import { SignOutConfirmDialog } from "@/components/auth/sign-out-confirm-dialog";
import { MobileBottomNav } from "@/components/mobile-bottom-nav";
import { useAppPreferences } from "@/components/providers/app-preferences";
import { formatMoney } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";

interface NavbarProps {
  isAuthenticated?: boolean;
  userEmail?: string | null;
  balanceXof?: number;
  balanceUsd?: number;
  isAdmin?: boolean;
  announcements?: PublicAnnouncement[];
}

export function Navbar({
  isAuthenticated = false,
  userEmail,
  balanceXof = 0,
  balanceUsd = 0,
  isAdmin = false,
  announcements = [],
}: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { currency, locale, setLocale } = useAppPreferences();
  const [signingOut, setSigningOut] = React.useState(false);
  const [signOutConfirmOpen, setSignOutConfirmOpen] = React.useState(false);
  const [langMenuOpen, setLangMenuOpen] = React.useState(false);
  const langMenuRef = React.useRef<HTMLDivElement | null>(null);

  const signedIn = isAuthenticated || Boolean(userEmail);
  const displayBalance = currency === "USD" ? balanceUsd : balanceXof;

  React.useEffect(() => {
    if (!langMenuOpen) return;
    function handleOutsideClick(e: MouseEvent) {
      if (
        langMenuRef.current &&
        !langMenuRef.current.contains(e.target as Node)
      ) {
        setLangMenuOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setLangMenuOpen(false);
    }
    window.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [langMenuOpen]);

  function handleBrandClick(e: React.MouseEvent<HTMLAnchorElement>) {
    try {
      sessionStorage.removeItem("izibooster_pending_order");
      localStorage.removeItem("izibooster_pending_order");
    } catch {
      // ignore
    }
    window.dispatchEvent(new Event("izibooster:reset-funnel"));
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (pathname === "/") {
      e.preventDefault();
      router.replace("/");
      router.refresh();
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      setSignOutConfirmOpen(false);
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
      icon: Plus,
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
      href: "/more",
      match: "/more",
      label: locale === "fr" ? "Plus" : "More",
      icon: Menu,
    },
    {
      href: "/contact",
      match: "/contact",
      label: "Contact",
      icon: Mail,
    },
  ];

  const languageSwitcher = (
    <div ref={langMenuRef} className="relative">
      <button
        type="button"
        onClick={() => setLangMenuOpen((prev) => !prev)}
        aria-expanded={langMenuOpen}
        aria-haspopup="menu"
        aria-label={locale === "fr" ? "Changer de langue" : "Change language"}
        className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-violet-200 bg-white px-2 text-[11px] font-semibold uppercase text-[#4b4466] transition-colors hover:border-violet-400 hover:text-violet-700 sm:h-9 sm:gap-1.5 sm:px-3 sm:text-xs dark:border-violet-800/60 dark:bg-[#221b38] dark:text-[#c7bfe3]"
      >
        <Globe className="size-3.5 text-violet-600 dark:text-violet-400" />
        <span>{locale.toUpperCase()}</span>
        <ChevronDown className="size-3 text-[#7b7399] dark:text-[#a59dc2]" />
      </button>

      {langMenuOpen && (
        <div
          role="menu"
          className="absolute right-0 mt-1.5 w-36 overflow-hidden rounded-xl border border-violet-200/80 bg-white p-1 shadow-lg dark:border-violet-800/60 dark:bg-[#1a142d]"
        >
          {(
            [
              { id: "fr", label: "Français" },
              { id: "en", label: "English" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              role="menuitem"
              onClick={() => {
                setLocale(opt.id);
                setLangMenuOpen(false);
              }}
              className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors ${
                locale === opt.id
                  ? "bg-violet-50 text-violet-700 dark:bg-violet-950/70 dark:text-violet-200"
                  : "text-[#4b4466] hover:bg-violet-50/60 dark:text-[#c7bfe3] dark:hover:bg-white/5"
              }`}
            >
              <span>{opt.label}</span>
              {locale === opt.id && (
                <Check className="size-3.5 text-violet-600 dark:text-violet-400" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-violet-200/80 bg-white/95 backdrop-blur-xl shadow-[0_6px_24px_-12px_rgba(124,58,237,0.16)] dark:border-violet-900/50 dark:bg-[#161126]/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              onClick={handleBrandClick}
              className="group flex shrink-0 items-center gap-2 sm:gap-2.5"
            >
              <div className="flex size-8 items-center justify-center rounded-xl bg-violet-600 text-white shadow-sm shadow-violet-600/30 transition-transform duration-150 group-hover:scale-105 sm:size-9">
                <Rocket className="size-4 sm:size-4.5" />
              </div>
              <div className="flex items-center">
                <span className="text-[15px] font-extrabold leading-none tracking-tight text-[#120d26] dark:text-white sm:text-lg">
                  Izi
                  <span className="text-violet-600 dark:text-violet-400">
                    Booster
                  </span>
                </span>
              </div>
            </Link>

            {/* Barre de navigation PC à côté d'IziBooster (connecté uniquement) */}
            {signedIn && (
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
                      prefetch={true}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-all ${
                        active
                          ? "bg-violet-600 text-white shadow-sm shadow-violet-600/25"
                          : "text-[#4b4466] hover:bg-white hover:text-violet-700 hover:shadow-xs dark:text-[#c7bfe3] dark:hover:bg-[#2d2447] dark:hover:text-white"
                      }`}
                    >
                      <Icon
                        className={`size-3.5 ${
                          active
                            ? "text-white"
                            : "text-violet-600 dark:text-violet-400"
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
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {signedIn ? (
              <>
                {isAdmin && (
                  <Link
                    href="/admin"
                    className="inline-flex h-8 items-center gap-1 rounded-full border border-violet-300 bg-violet-50 px-2 text-xs font-semibold text-violet-700 transition-colors hover:bg-violet-100 lg:hidden dark:border-violet-700/60 dark:bg-violet-950/60 dark:text-violet-200"
                    title="Accéder au panel Admin"
                    aria-label="Accéder au panel Admin"
                  >
                    <ShieldCheck className="size-3.5 text-violet-600 dark:text-violet-300" />
                    <span className="hidden sm:inline">Admin</span>
                  </Link>
                )}

                <Link
                  href="/wallet"
                  prefetch={true}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-violet-200 bg-white px-2.5 text-xs font-bold text-[#120d26] shadow-xs transition-all hover:border-violet-400 hover:bg-violet-50/50 sm:h-9 sm:gap-2 sm:px-3 dark:border-violet-800/60 dark:bg-[#221b38] dark:text-white dark:hover:bg-[#2d2447]"
                >
                  <span className="tabular-nums">
                    {formatMoney(displayBalance, currency)}
                  </span>
                  <span className="inline-flex size-5 items-center justify-center rounded-full bg-violet-600 text-white">
                    <Plus className="size-3" strokeWidth={2.5} />
                  </span>
                </Link>

                <Link
                  href="/contact"
                  aria-label={locale === "fr" ? "Contacter le support" : "Contact support"}
                  title={locale === "fr" ? "Contacter le support" : "Contact support"}
                  className={`inline-flex size-8 items-center justify-center rounded-full border transition-colors lg:hidden ${
                    pathname.startsWith("/contact")
                      ? "border-violet-600 bg-violet-600 text-white"
                      : "border-violet-200 bg-white text-[#4b4466] hover:border-violet-400 hover:text-violet-700 dark:border-violet-800/60 dark:bg-[#221b38] dark:text-[#c7bfe3]"
                  }`}
                >
                  <Mail className="size-3.5" />
                </Link>

                {languageSwitcher}

                <button
                  type="button"
                  onClick={() => setSignOutConfirmOpen(true)}
                  title={locale === "fr" ? "Se déconnecter" : "Sign out"}
                  aria-label={locale === "fr" ? "Se déconnecter" : "Sign out"}
                  className="hidden h-9 cursor-pointer items-center gap-1.5 rounded-full border border-violet-200 bg-white px-3 text-xs font-semibold text-[#5b5478] transition-colors hover:border-destructive/40 hover:bg-destructive/5 hover:text-destructive lg:inline-flex dark:border-violet-800/60 dark:bg-[#221b38] dark:text-[#c7bfe3]"
                >
                  <LogOut className="size-3.5" />
                  <span>{locale === "fr" ? "Déconnexion" : "Sign out"}</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/contact"
                  aria-label={locale === "fr" ? "Contact" : "Contact"}
                  title={locale === "fr" ? "Contacter le support" : "Contact support"}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-2 text-[11px] font-semibold transition-colors sm:h-9 sm:px-3 sm:text-xs ${
                    pathname.startsWith("/contact")
                      ? "border-violet-600 bg-violet-50 text-violet-700 dark:bg-violet-950/70 dark:text-violet-200"
                      : "border-violet-200 bg-white text-[#4b4466] hover:border-violet-400 hover:text-violet-700 dark:border-violet-800/60 dark:bg-[#221b38] dark:text-[#c7bfe3]"
                  }`}
                >
                  <Mail className="size-3.5 text-violet-600 dark:text-violet-400" />
                  <span className="hidden sm:inline">Contact</span>
                </Link>
                <Link
                  href="/connexion"
                  className="inline-flex h-8 items-center rounded-full border border-violet-200 bg-white px-2.5 text-[11px] font-semibold text-[#120d26] transition-colors hover:border-violet-400 hover:bg-violet-50 sm:h-9 sm:px-3.5 sm:text-xs dark:border-violet-800/60 dark:bg-[#221b38] dark:text-white"
                >
                  {locale === "fr" ? "Connexion" : "Sign in"}
                </Link>
                <Link
                  href="/inscription"
                  className="btn-shimmer inline-flex h-8 items-center rounded-full bg-violet-600 px-2.5 text-[11px] font-semibold text-white shadow-sm shadow-violet-600/25 transition-all hover:bg-violet-700 sm:h-9 sm:px-3.5 sm:text-xs"
                >
                  {locale === "fr" ? "Inscription" : "Sign up"}
                </Link>
                {languageSwitcher}
              </>
            )}
          </div>
        </div>
      </header>

      {/* Annonces administrateur diffusées aux clients connectés */}
      {signedIn &&
        announcements.length > 0 &&
        !pathname.startsWith("/admin") && (
          <ClientAnnouncementsBanner announcements={announcements} />
        )}

      {/* Barre de navigation fixe en bas sur mobile (réservée aux utilisateurs connectés) */}
      {signedIn && <MobileBottomNav />}

      <SignOutConfirmDialog
        open={signOutConfirmOpen}
        onOpenChange={setSignOutConfirmOpen}
        onConfirm={handleSignOut}
        loading={signingOut}
      />
    </>
  );
}
