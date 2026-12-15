"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { List, Menu, Plus, Wallet } from "lucide-react";
import { useAppPreferences } from "@/components/providers/app-preferences";

interface MobileBottomNavProps {
  onNavigate?: () => void;
}

export function MobileBottomNav({ onNavigate }: MobileBottomNavProps) {
  const pathname = usePathname();
  const { locale } = useAppPreferences();

  const isOrderActive = pathname === "/";
  const isOrdersActive = pathname.startsWith("/orders");
  const isWalletActive = pathname.startsWith("/wallet");
  const isMoreActive = pathname.startsWith("/more");

  const itemBaseClass =
    "flex h-full cursor-pointer flex-col items-center justify-center gap-1 px-1 text-[11px] leading-tight transition-colors";

  return (
    <nav
      data-mobile-bottom-nav
      aria-label="Navigation mobile"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-violet-200/80 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_-8px_rgba(124,58,237,0.12)] backdrop-blur-xl lg:hidden dark:border-violet-900/50 dark:bg-[#161126]/95"
    >
      <div className="mx-auto grid h-16 max-w-lg grid-cols-4 items-center">
        <Link
          href="/"
          prefetch={true}
          onClick={onNavigate}
          className={`${itemBaseClass} ${
            isOrderActive
              ? "font-semibold text-violet-600 dark:text-violet-400"
              : "font-medium text-[#4b4466] hover:text-violet-700 dark:text-[#a59dc2] dark:hover:text-violet-300"
          }`}
        >
          <Plus className="size-5 shrink-0" strokeWidth={2.1} />
          <span className="truncate">
            {locale === "fr" ? "Commander" : "Order"}
          </span>
        </Link>

        <Link
          href="/orders"
          prefetch={true}
          onClick={onNavigate}
          className={`${itemBaseClass} ${
            isOrdersActive
              ? "font-semibold text-violet-600 dark:text-violet-400"
              : "font-medium text-[#4b4466] hover:text-violet-700 dark:text-[#a59dc2] dark:hover:text-violet-300"
          }`}
        >
          <List className="size-5 shrink-0" strokeWidth={1.9} />
          <span className="truncate">
            {locale === "fr" ? "Mes commandes" : "Orders"}
          </span>
        </Link>

        <Link
          href="/wallet"
          prefetch={true}
          onClick={onNavigate}
          className={`${itemBaseClass} ${
            isWalletActive
              ? "font-semibold text-violet-600 dark:text-violet-400"
              : "font-medium text-[#4b4466] hover:text-violet-700 dark:text-[#a59dc2] dark:hover:text-violet-300"
          }`}
        >
          <Wallet className="size-5 shrink-0" strokeWidth={1.85} />
          <span className="truncate">
            {locale === "fr" ? "Portefeuille" : "Wallet"}
          </span>
        </Link>

        <Link
          href="/more"
          prefetch={true}
          onClick={onNavigate}
          className={`${itemBaseClass} ${
            isMoreActive
              ? "font-semibold text-violet-600 dark:text-violet-400"
              : "font-medium text-[#4b4466] hover:text-violet-700 dark:text-[#a59dc2] dark:hover:text-violet-300"
          }`}
        >
          <Menu className="size-5 shrink-0" strokeWidth={1.9} />
          <span className="truncate">{locale === "fr" ? "Plus" : "More"}</span>
        </Link>
      </div>
    </nav>
  );
}
