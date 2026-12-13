"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, ShoppingBag, Tag, Zap } from "lucide-react";

const ITEMS = [
  { href: "/#commander", match: "/", label: "Commander", icon: Zap },
  { href: "/tarifs", match: "/tarifs", label: "Tarifs", icon: Tag },
  { href: "/dashboard", match: "/dashboard", label: "Suivi", icon: ShoppingBag },
  { href: "/dashboard?recharge=1", match: "/connexion", label: "Solde", icon: LayoutDashboard },
] as const;

export function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigation rapide mobile"
      className="border-t border-violet-100 bg-[#faf8ff]/95 px-3 py-2 lg:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-4 gap-1.5">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            item.match === "/"
              ? pathname === "/"
              : pathname.startsWith(item.match);

          return (
            <Link
              key={item.label}
              href={item.href}
              className={`flex items-center justify-center gap-1.5 rounded-full border py-1.5 text-[11px] font-semibold transition-all ${
                active
                  ? "border-violet-600 bg-violet-600 text-white shadow-sm shadow-violet-600/20"
                  : "border-violet-200/80 bg-white text-[#4b4466] hover:border-violet-400 hover:text-violet-700"
              }`}
            >
              <Icon
                className={`size-3.5 shrink-0 ${
                  active ? "text-white" : "text-violet-600"
                }`}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
