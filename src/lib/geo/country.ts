export interface CountryInfo {
  code: string;
  nameFr: string;
  nameEn: string;
  defaultCurrency: "XOF" | "USD";
}

export const COUNTRIES: CountryInfo[] = [
  { code: "BJ", nameFr: "Bénin", nameEn: "Benin", defaultCurrency: "XOF" },
  { code: "CI", nameFr: "Côte d'Ivoire", nameEn: "Ivory Coast", defaultCurrency: "XOF" },
  { code: "SN", nameFr: "Sénégal", nameEn: "Senegal", defaultCurrency: "XOF" },
  { code: "TG", nameFr: "Togo", nameEn: "Togo", defaultCurrency: "XOF" },
  { code: "BF", nameFr: "Burkina Faso", nameEn: "Burkina Faso", defaultCurrency: "XOF" },
  { code: "ML", nameFr: "Mali", nameEn: "Mali", defaultCurrency: "XOF" },
  { code: "NE", nameFr: "Niger", nameEn: "Niger", defaultCurrency: "XOF" },
  { code: "GW", nameFr: "Guinée-Bissau", nameEn: "Guinea-Bissau", defaultCurrency: "XOF" },
  { code: "CM", nameFr: "Cameroun", nameEn: "Cameroon", defaultCurrency: "XOF" },
  { code: "CG", nameFr: "Congo", nameEn: "Congo", defaultCurrency: "XOF" },
  { code: "CD", nameFr: "RD Congo", nameEn: "DR Congo", defaultCurrency: "USD" },
  { code: "GA", nameFr: "Gabon", nameEn: "Gabon", defaultCurrency: "XOF" },
  { code: "GN", nameFr: "Guinée", nameEn: "Guinea", defaultCurrency: "USD" },
  { code: "TD", nameFr: "Tchad", nameEn: "Chad", defaultCurrency: "XOF" },
  { code: "CF", nameFr: "Centrafrique", nameEn: "Central African Republic", defaultCurrency: "XOF" },
  { code: "MA", nameFr: "Maroc", nameEn: "Morocco", defaultCurrency: "USD" },
  { code: "TN", nameFr: "Tunisie", nameEn: "Tunisia", defaultCurrency: "USD" },
  { code: "DZ", nameFr: "Algérie", nameEn: "Algeria", defaultCurrency: "USD" },
  { code: "FR", nameFr: "France", nameEn: "France", defaultCurrency: "USD" },
  { code: "BE", nameFr: "Belgique", nameEn: "Belgium", defaultCurrency: "USD" },
  { code: "CA", nameFr: "Canada", nameEn: "Canada", defaultCurrency: "USD" },
  { code: "US", nameFr: "États-Unis", nameEn: "United States", defaultCurrency: "USD" },
  { code: "GB", nameFr: "Royaume-Uni", nameEn: "United Kingdom", defaultCurrency: "USD" },
];

const TIMEZONE_TO_COUNTRY: Record<string, string> = {
  "Africa/Porto-Novo": "BJ",
  "Africa/Abidjan": "CI",
  "Africa/Dakar": "SN",
  "Africa/Lome": "TG",
  "Africa/Ouagadougou": "BF",
  "Africa/Bamako": "ML",
  "Africa/Niamey": "NE",
  "Africa/Bissau": "GW",
  "Africa/Douala": "CM",
  "Africa/Brazzaville": "CG",
  "Africa/Kinshasa": "CD",
  "Africa/Lubumbashi": "CD",
  "Africa/Libreville": "GA",
  "Africa/Conakry": "GN",
  "Africa/Ndjamena": "TD",
  "Africa/Bangui": "CF",
  "Africa/Casablanca": "MA",
  "Africa/Tunis": "TN",
  "Africa/Algiers": "DZ",
  "Europe/Paris": "FR",
  "Europe/Brussels": "BE",
  "Europe/London": "GB",
  "America/Toronto": "CA",
  "America/Montreal": "CA",
  "America/New_York": "US",
};

export function findCountryByCode(code?: string | null): CountryInfo | null {
  if (!code) return null;
  const upper = code.trim().toUpperCase();
  return COUNTRIES.find((c) => c.code === upper) ?? null;
}

export function getCountryDisplayName(
  code: string,
  locale: "fr" | "en"
): string {
  const known = findCountryByCode(code);
  if (known) {
    return locale === "fr" ? known.nameFr : known.nameEn;
  }

  try {
    const display = new Intl.DisplayNames([locale], { type: "region" });
    return display.of(code.toUpperCase()) || code.toUpperCase();
  } catch {
    return code.toUpperCase();
  }
}

export function countryCodeToFlagEmoji(code: string): string {
  const clean = code.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(clean)) return "🌍";
  return String.fromCodePoint(
    0x1f1e6 + clean.charCodeAt(0) - 65,
    0x1f1e6 + clean.charCodeAt(1) - 65
  );
}

export function detectCountryFromBrowser(): string | null {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && TIMEZONE_TO_COUNTRY[tz]) {
      return TIMEZONE_TO_COUNTRY[tz];
    }

    const langs = navigator.languages?.length
      ? navigator.languages
      : [navigator.language];
    for (const lang of langs) {
      const match = lang.match(/[-_]([A-Za-z]{2})$/);
      if (match) {
        return match[1].toUpperCase();
      }
    }
  } catch {
    // ignore
  }
  return null;
}

export function detectCountryFromHeaders(
  headerStore: Pick<Headers, "get">
): string | null {
  const vercelCountry = headerStore.get("x-vercel-ip-country");
  if (vercelCountry && /^[A-Za-z]{2}$/.test(vercelCountry) && vercelCountry !== "XX") {
    return vercelCountry.toUpperCase();
  }

  const cfCountry = headerStore.get("cf-ipcountry");
  if (cfCountry && /^[A-Za-z]{2}$/.test(cfCountry) && cfCountry !== "XX") {
    return cfCountry.toUpperCase();
  }

  const acceptLang = headerStore.get("accept-language");
  if (acceptLang) {
    const match = acceptLang.match(/[a-z]{2}[-_]([A-Z]{2})/);
    if (match) {
      return match[1].toUpperCase();
    }
  }

  return null;
}
