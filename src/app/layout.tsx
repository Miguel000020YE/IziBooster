import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { MobileBottomNav } from "@/components/mobile-bottom-nav";
import { AppPreferencesProvider } from "@/components/providers/app-preferences";
import { PwaRegister } from "@/components/pwa-register";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const appUrl =
  process.env.NEXT_PUBLIC_APP_URL || "https://www.izibooster.site";

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "IziBooster — Panel SMM Automatisé en Afrique de l'Ouest",
    template: "%s | IziBooster",
  },
  description:
    "Boostez votre visibilité sur TikTok, Instagram, Facebook, YouTube, Telegram et WhatsApp. Paiement Mobile Money (Wave, Orange Money, MTN, Moov) en FCFA (XOF) et USD.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icons/icon.svg",
    apple: "/icons/icon.svg",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "IziBooster",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background pb-16 text-foreground selection:bg-violet-200 selection:text-violet-950 lg:pb-0">
        <AppPreferencesProvider>
          <PwaRegister />
          {children}
          <MobileBottomNav />
        </AppPreferencesProvider>
      </body>
    </html>
  );
}
