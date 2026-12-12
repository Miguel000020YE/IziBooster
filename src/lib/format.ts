import type { Currency } from "@/types/database";

export function formatMoney(amount: number, currency: Currency = "XOF"): string {
  if (currency === "USD") {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  }

  return `${new Intl.NumberFormat("fr-FR", {
    maximumFractionDigits: 0,
  }).format(Math.round(amount))} FCFA`;
}

export function computeOrderPrice(
  quantity: number,
  ratePerThousand: number,
  currency: Currency
): number {
  const raw = (quantity / 1000) * ratePerThousand;
  if (currency === "USD") {
    return Math.round(raw * 100) / 100;
  }
  return Math.max(1, Math.ceil(raw));
}

export function formatServiceTitle(name: string): string {
  return name
    .replace(/\s*[\[\(\{]\s*exosupplier\s*[\]\)\}]/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function formatRelativeDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
