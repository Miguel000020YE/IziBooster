import type { SmmPlatform } from "@/types/database";

export interface PlatformMeta {
  id: SmmPlatform;
  label: string;
  accentClass: string;
  samplePlaceholder: string;
}

export const SMM_PLATFORMS: readonly PlatformMeta[] = [
  {
    id: "tiktok",
    label: "TikTok",
    accentClass: "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900",
    samplePlaceholder: "https://www.tiktok.com/@votrecompte/video/...",
  },
  {
    id: "instagram",
    label: "Instagram",
    accentClass: "bg-pink-600 text-white",
    samplePlaceholder: "https://www.instagram.com/p/...",
  },
  {
    id: "facebook",
    label: "Facebook",
    accentClass: "bg-blue-600 text-white",
    samplePlaceholder: "https://www.facebook.com/...",
  },
  {
    id: "youtube",
    label: "YouTube",
    accentClass: "bg-red-600 text-white",
    samplePlaceholder: "https://www.youtube.com/watch?v=...",
  },
  {
    id: "telegram",
    label: "Telegram",
    accentClass: "bg-sky-500 text-white",
    samplePlaceholder: "https://t.me/votre_canal",
  },
  {
    id: "whatsapp",
    label: "WhatsApp",
    accentClass: "bg-emerald-600 text-white",
    samplePlaceholder: "https://whatsapp.com/channel/...",
  },
  {
    id: "x",
    label: "X (Twitter)",
    accentClass: "bg-neutral-800 text-white",
    samplePlaceholder: "https://x.com/votrecompte/status/...",
  },
] as const;

export const PAYMENT_METHODS = [
  { id: "wave", label: "Wave" },
  { id: "orange_money", label: "Orange Money" },
  { id: "mtn_momo", label: "MTN MoMo" },
  { id: "moov_money", label: "Moov Money" },
  { id: "card", label: "Carte Bancaire" },
] as const;
