import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { VisitTracker } from "@/components/analytics/visit-tracker";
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
    default: "IziBooster — Boost Réseaux Sociaux en Afrique",
    template: "%s | IziBooster",
  },
  description:
    "Boostez votre visibilité sur TikTok, Instagram, Facebook, YouTube, Telegram et WhatsApp en FCFA (XOF) et USD.",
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
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("izibooster_theme");var d=t==="dark"||(t==="system"&&window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches);if(d)document.documentElement.classList.add("dark");}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground selection:bg-violet-200 selection:text-violet-950 has-[[data-mobile-bottom-nav]]:pb-16 lg:has-[[data-mobile-bottom-nav]]:pb-0">
        <AppPreferencesProvider>
          <PwaRegister />
          <VisitTracker />
          {children}
        </AppPreferencesProvider>
      </body>
    </html>
  );
}
