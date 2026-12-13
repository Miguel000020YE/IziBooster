"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, Mail, ShieldCheck, User } from "lucide-react";
import { GoogleAuthButton } from "@/components/auth/google-button";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

interface AuthFormProps {
  mode: "login" | "signup";
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const refParam = searchParams.get("ref");
  const callbackError =
    searchParams.get("error") === "auth_callback"
      ? searchParams.get("message") ||
        "La connexion Google a échoué. Vérifiez la configuration OAuth ou réessayez."
      : null;

  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const supabaseReady = isSupabaseConfigured();
  const displayedError = error ?? callbackError;

  React.useEffect(() => {
    if (refParam) {
      try {
        localStorage.setItem("izibooster_ref", refParam.toUpperCase());
      } catch {
        // ignore
      }
    }
  }, [refParam]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!supabaseReady) {
      setError(
        "Supabase n'est pas configuré pour ce déploiement (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY manquants dans Vercel ou .env.local, puis redéployer)."
      );
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const cleanEmail = email.trim();

      if (mode === "signup") {
        let savedRef = refParam ?? undefined;
        if (!savedRef) {
          try {
            savedRef = localStorage.getItem("izibooster_ref") ?? undefined;
          } catch {
            savedRef = undefined;
          }
        }

        const res = await fetch("/api/auth/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: cleanEmail,
            password,
            fullName: fullName.trim() || undefined,
            referralCode: savedRef,
          }),
        });

        const data = (await res.json()) as { ok?: boolean; error?: string };
        if (!res.ok || !data.ok) {
          setError(data.error || "Impossible de créer le compte.");
          return;
        }

        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (signInError) {
          setError(
            "Compte créé, mais connexion automatique impossible. Connectez-vous ci-dessous."
          );
          return;
        }

        router.push("/dashboard");
        router.refresh();
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (signInError) {
          setError("Email ou mot de passe incorrect.");
          return;
        }

        router.push("/dashboard");
        router.refresh();
      }
    } catch {
      setError("Erreur réseau. Veuillez réessayer.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="mx-auto w-full max-w-md shadow-md">
      <CardHeader>
        <CardTitle className="text-2xl">
          {mode === "signup" ? "Créer un compte IziBooster" : "Connexion"}
        </CardTitle>
        <CardDescription>
          {mode === "signup"
            ? "Accès instantané en 1 clic — aucune confirmation par email requise."
            : "Connectez-vous pour gérer votre portefeuille et suivre vos commandes."}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <GoogleAuthButton
          nextPath="/dashboard"
          disabled={loading}
          onError={(msg) => setError(msg)}
        />

        <div className="flex items-center gap-3 py-1 text-xs text-muted-foreground">
          <div className="h-px flex-1 bg-border" />
          <span>ou par email</span>
          <div className="h-px flex-1 bg-border" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <div className="space-y-1.5">
              <Label htmlFor="auth-fullname">Nom complet (optionnel)</Label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" />
                <Input
                  id="auth-fullname"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ex: Awa Koné"
                  className="pl-9"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="auth-email">Email</Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" />
              <Input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="vous@exemple.com"
                className="pl-9"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="auth-password">Mot de passe</Label>
            <Input
              id="auth-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="6 caractères minimum"
            />
          </div>

          {displayedError && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {displayedError}
            </div>
          )}

          <Button type="submit" className="w-full" size="lg" disabled={loading}>
            {loading && <Loader2 className="mr-2 size-4 animate-spin" />}
            {mode === "signup" ? "Créer mon compte" : "Se connecter"}
          </Button>
        </form>

        <p className="text-center text-xs text-muted-foreground">
          {mode === "signup" ? (
            <>
              Déjà inscrit ?{" "}
              <Link
                href="/connexion"
                className="font-semibold text-primary hover:underline"
              >
                Se connecter
              </Link>
            </>
          ) : (
            <>
              Nouveau sur IziBooster ?{" "}
              <Link
                href="/inscription"
                className="font-semibold text-primary hover:underline"
              >
                Créer un compte
              </Link>
            </>
          )}
        </p>

        <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
          <ShieldCheck className="size-3.5 text-emerald-600" />
          Accès direct au tableau de bord
        </p>

        <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
          En continuant, vous acceptez nos{" "}
          <Link
            href="/conditions-utilisation"
            className="font-medium text-violet-700 hover:underline"
          >
            Conditions d&apos;utilisation
          </Link>
          , nos{" "}
          <Link href="/cgu" className="font-medium text-violet-700 hover:underline">
            CGU
          </Link>{" "}
          et notre{" "}
          <Link
            href="/politique-de-confidentialite"
            className="font-medium text-violet-700 hover:underline"
          >
            Politique de confidentialité
          </Link>
          .
        </p>
      </CardContent>
    </Card>
  );
}
