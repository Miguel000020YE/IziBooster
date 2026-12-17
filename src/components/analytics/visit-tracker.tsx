"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { detectCountryFromBrowser } from "@/lib/geo/country";

const VISIT_SESSION_KEY = "izibooster_visit_logged";

export function VisitTracker() {
  const pathname = usePathname();

  React.useEffect(() => {
    try {
      if (sessionStorage.getItem(VISIT_SESSION_KEY)) {
        return;
      }

      const sessionId =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

      sessionStorage.setItem(VISIT_SESSION_KEY, sessionId);

      void fetch("/api/analytics/visit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({
          sessionId,
          path: pathname || "/",
          countryCode: detectCountryFromBrowser(),
        }),
      });
    } catch {
      // Ignore les erreurs de stockage / réseau
    }
  }, [pathname]);

  return null;
}
