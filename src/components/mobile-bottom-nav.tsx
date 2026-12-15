"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { List, Menu, Plus, Wallet } from "lucide-react";

interface MobileBottomNavProps {
  moreOpen?: boolean;
  onToggleMore?: () => void;
  onNavigate?: () => void;
}

function MobileBottomNavContent({
  moreOpen = false,
  onToggleMore,
  onNavigate,
}: MobileBottomNavProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isRecharge = searchParams.get("recharge") === "1";

  const isOrderActive = !moreOpen && pathname === "/";
  const isOrdersActive =
    !moreOpen && pathname.startsWith("/dashboard") && !isRecharge;
  const isWalletActive =
    !moreOpen && pathname.startsWith("/dashboard") && isRecharge;

  const itemBaseClass =
    "flex h-full cursor-pointer flex-col items-center justify-center gap-1 px-1 text-[11px] leading-tight transition-colors";

  return (
    <nav
      aria-label="Navigation mobile"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-violet-200/80 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_-8px_rgba(124,58,237,0.12)] backdrop-blur-xl lg:hidden"
    >
      <div className="mx-auto grid h-16 max-w-lg grid-cols-4 items-center">
        <Link
          href="/#commander"
          onClick={onNavigate}
          className={`${itemBaseClass} ${
            isOrderActive
              ? "font-semibold text-violet-600"
              : "font-medium text-[#4b4466] hover:text-violet-700"
          }`}
        >
          <Plus className="size-5 shrink-0" strokeWidth={2.1} />
          <span className="truncate">Commander</span>
        </Link>

        <Link
          href="/dashboard"
          onClick={onNavigate}
          className={`${itemBaseClass} ${
            isOrdersActive
              ? "font-semibold text-violet-600"
              : "font-medium text-[#4b4466] hover:text-violet-700"
          }`}
        >
          <List className="size-5 shrink-0" strokeWidth={1.9} />
          <span className="truncate">Mes commandes</span>
        </Link>

        <Link
          href="/dashboard?recharge=1"
          onClick={onNavigate}
          className={`${itemBaseClass} ${
            isWalletActive
              ? "font-semibold text-violet-600"
              : "font-medium text-[#4b4466] hover:text-violet-700"
          }`}
        >
          <Wallet className="size-5 shrink-0" strokeWidth={1.85} />
          <span className="truncate">Portefeuille</span>
        </Link>

        {onToggleMore ? (
          <button
            type="button"
            onClick={onToggleMore}
            aria-expanded={moreOpen}
            className={`${itemBaseClass} ${
              moreOpen
                ? "font-semibold text-violet-600"
                : "font-medium text-[#4b4466] hover:text-violet-700"
            }`}
          >
            <Menu className="size-5 shrink-0" strokeWidth={1.9} />
            <span className="truncate">Plus</span>
          </button>
        ) : (
          <Link
            href="/tarifs"
            onClick={onNavigate}
            className={`${itemBaseClass} font-medium text-[#4b4466] hover:text-violet-700`}
          >
            <Menu className="size-5 shrink-0" strokeWidth={1.9} />
            <span className="truncate">Plus</span>
          </Link>
        )}
      </div>
    </nav>
  );
}

export function MobileBottomNav(props: MobileBottomNavProps) {
  return (
    <React.Suspense fallback={null}>
      <MobileBottomNavContent {...props} />
    </React.Suspense>
  );
}
