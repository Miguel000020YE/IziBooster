import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    "https://www.izibooster.site";

  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/services/",
          "/politique-de-confidentialite",
          "/conditions-utilisation",
          "/cgu",
          "/politique-remboursement",
          "/mentions-legales",
        ],
        disallow: [
          "/api/",
          "/admin/",
          "/dashboard/",
          "/orders/",
          "/wallet/",
          "/more/",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
