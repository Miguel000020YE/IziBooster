"use client";

import * as React from "react";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import type { AnnouncementSeverity } from "@/types/database";

export interface PublicAnnouncement {
  id: string;
  title: string;
  message: string;
  severity: AnnouncementSeverity;
  created_at: string;
}

interface ClientAnnouncementsBannerProps {
  announcements: PublicAnnouncement[];
}

const DISMISSED_KEY = "izibooster_dismissed_announcements";

function subscribeDismissed(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("izibooster:dismiss-announcement", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("izibooster:dismiss-announcement", callback);
  };
}

let cachedRaw: string | null = null;
let cachedParsed: string[] = [];

function getDismissedSnapshot(): string[] {
  try {
    const raw = localStorage.getItem(DISMISSED_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = [];
      return cachedParsed;
    }
    const parsed = JSON.parse(raw);
    cachedParsed = Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string")
      : [];
    return cachedParsed;
  } catch {
    return [];
  }
}

const SERVER_EMPTY: string[] = [];

const SEVERITY_STYLE: Record<
  AnnouncementSeverity,
  { wrap: string; icon: typeof Info; iconClass: string }
> = {
  info: {
    wrap: "border-violet-200 bg-violet-50/90 text-[#120d26] dark:border-violet-700/60 dark:bg-violet-950/60 dark:text-violet-100",
    icon: Info,
    iconClass: "text-violet-600 dark:text-violet-300",
  },
  warning: {
    wrap: "border-amber-300 bg-amber-50/95 text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-100",
    icon: AlertTriangle,
    iconClass: "text-amber-600 dark:text-amber-300",
  },
  success: {
    wrap: "border-emerald-300 bg-emerald-50/95 text-emerald-950 dark:border-emerald-700/60 dark:bg-emerald-950/50 dark:text-emerald-100",
    icon: CheckCircle2,
    iconClass: "text-emerald-600 dark:text-emerald-300",
  },
};

export function ClientAnnouncementsBanner({
  announcements,
}: ClientAnnouncementsBannerProps) {
  const dismissedIds = React.useSyncExternalStore(
    subscribeDismissed,
    getDismissedSnapshot,
    () => SERVER_EMPTY
  );

  const visible = React.useMemo(
    () => announcements.filter((a) => !dismissedIds.includes(a.id)),
    [announcements, dismissedIds]
  );

  if (visible.length === 0) return null;

  function dismiss(id: string) {
    try {
      const next = Array.from(new Set([...dismissedIds, id])).slice(-50);
      localStorage.setItem(DISMISSED_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event("izibooster:dismiss-announcement"));
    } catch {
      // ignore
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-2 px-4 pt-3 sm:px-6">
      {visible.map((item) => {
        const meta = SEVERITY_STYLE[item.severity] ?? SEVERITY_STYLE.info;
        const Icon = meta.icon;
        return (
          <div
            key={item.id}
            role="status"
            className={`flex items-start justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs shadow-xs ${meta.wrap}`}
          >
            <div className="flex min-w-0 items-start gap-2.5">
              <Icon className={`mt-0.5 size-4 shrink-0 ${meta.iconClass}`} />
              <div className="min-w-0 space-y-0.5">
                <p className="font-bold leading-snug">{item.title}</p>
                <p className="leading-relaxed opacity-90">{item.message}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              aria-label="Masquer le message"
              className="shrink-0 cursor-pointer rounded-md p-1 opacity-70 transition-opacity hover:opacity-100"
            >
              <X className="size-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
