"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { getSupabasePublicEnv, isSupabaseConfigured } from "@/lib/supabase/env";

interface GoogleAuthButtonProps {
  nextPath?: string;
  disabled?: boolean;
  onError: (message: string) => void;
}

export function GoogleAuthButton({
  nextPath = "/dashboard",
  disabled = false,
  onError,
}: GoogleAuthButtonProps) {
  const [loading, setLoading] = React.useState(false);

  async function handleGoogle() {
    if (!isSupabaseConfigured()) {
      onError(
        "Supabase n'est pas configuré (variables NEXT_PUBLIC_SUPABASE_* manquantes)."
      );
      return;
    }

    setLoading(true);
    try {
      // Vérifie rapidement si le provider Google est activé côté Supabase
      // pour éviter d'envoyer l'utilisateur sur une page d'erreur JSON brute.
      try {
        const { url, anonKey } = getSupabasePublicEnv();
        const res = await fetch(`${url}/auth/v1/settings`, {
          headers: { apikey: anonKey },
          signal: AbortSignal.timeout(2500),
        });
        if (res.ok) {
          const settings = (await res.json()) as {
            external?: { google?: boolean };
          };
          if (settings.external?.google === false) {
            onError(
              "La connexion Google n'est pas encore activée dans Supabase (Authentication → Providers → Google). Utilisez la création rapide par email juste en dessous ou activez Google."
            );
            setLoading(false);
            return;
          }
        }
      } catch {
        // Ignore si le pré-contrôle échoue (réseau/CORS) et tente OAuth directement.
      }

      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
            nextPath
          )}`,
          queryParams: {
            prompt: "select_account",
          },
        },
      });

      if (error) {
        onError(error.message);
        setLoading(false);
      }
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : "Impossible de lancer la connexion Google."
      );
      setLoading(false);
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      disabled={disabled || loading}
      onClick={handleGoogle}
      className="h-11 w-full gap-2.5 border-violet-200 bg-white font-semibold text-[#120d26] shadow-xs hover:border-violet-400 hover:bg-violet-50/60"
    >
      {loading ? (
        <Loader2 className="size-4 animate-spin text-violet-600" />
      ) : (
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 shrink-0">
          <path
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            fill="#4285F4"
          />
          <path
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            fill="#34A853"
          />
          <path
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            fill="#FBBC05"
          />
          <path
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            fill="#EA4335"
          />
        </svg>
      )}
      <span>Continuer avec Google</span>
    </Button>
  );
}
