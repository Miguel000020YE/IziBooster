import type { MetadataRoute } from "next";
import { SEO_SERVICE_PAGES } from "@/lib/catalog/fallback-services";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    "https://izibooster.com";

  const lastModified = new Date("2026-12-03T00:00:00.000Z");

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${baseUrl}/tarifs`,
      lastModified,
      changeFrequency: "daily",
      priority: 0.95,
    },
    {
      url: `${baseUrl}/connexion`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/inscription`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.6,
    },
  ];

  const seoRoutes: MetadataRoute.Sitemap = SEO_SERVICE_PAGES.map((page) => ({
    url: `${baseUrl}/services/${page.platform}/${page.slug}`,
    lastModified,
    changeFrequency: "weekly",
    priority: 0.9,
  }));

  return [...staticRoutes, ...seoRoutes];
}
