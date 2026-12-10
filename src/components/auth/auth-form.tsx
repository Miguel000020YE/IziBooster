"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, Mail, ShieldCheck, User } from "lucide-react";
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

  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [info, setInfo] = React.useState<string | null>(null);

  const supabaseReady = isSupabaseConfigured();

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
    setInfo(null);

    if (!supabaseReady) {
      setError(
        "Supabase n'est pas configuré pour ce déploiement (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY manquants dans Vercel ou .env.local, puis redéployer)."
      );
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();

      if (mode === "signup") {
        let savedRef = refParam ?? undefined;
        if (!savedRef) {
          try {
            savedRef = localStorage.getItem("izibooster_ref") ?? undefined;
          } catch {
            savedRef = undefined;
          }
        }

        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              referral_code: savedRef,
            },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
          },
        });

        if (signUpError) {
          setError(signUpError.message);
          return;
        }

        if (data.session) {
          router.push("/dashboard");
          router.refresh();
        } else {
          setInfo(
            "Compte créé ! Vérifiez votre boîte email pour confirmer votre inscription."
          );
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (signInError) {
          setError("Email ou mot de passe incorrect.");
          return;
        }

        router.push("/dashboard");
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    if (!supabaseReady) {
      setError(
        "Supabase n'est pas configuré (variables NEXT_PUBLIC_SUPABASE_* manquantes dans Vercel ou .env.local)."
      );
      return;
    }
    const supabase = createClient();
    const { error: oauthErr } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
      },
    });
    if (oauthErr) setError(oauthErr.message);
  }

  return (
    <Card className="mx-auto w-full max-w-md shadow-md">
      <CardHeader>
        <CardTitle className="text-2xl">
          {mode === "signup" ? "Créer un compte IziBooster" : "Connexion"}
        </CardTitle>
        <CardDescription>
          {mode === "signup"
            ? "Accédez au panel SMM et rechargez par Mobile Money en 20s."
            : "Connectez-vous pour gérer votre portefeuille et suivre vos commandes."}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <div className="space-y-1.5">
              <Label htmlFor="auth-fullname">Nom complet</Label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" />
                <Input
                  id="auth-fullname"
                  required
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

          {error && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {error}
            </div>
          )}
          {info && (
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
              {info}
            </div>
          )}

          <Button type="submit" className="w-full" size="lg" disabled={loading}>
            {loading && <Loader2 className="mr-2 size-4 animate-spin" />}
            {mode === "signup" ? "Créer mon compte" : "Se connecter"}
          </Button>
        </form>

        <div className="relative py-1 text-center text-xs text-muted-foreground">
          <span className="bg-card px-2">ou</span>
          <div className="absolute inset-x-0 top-1/2 -z-10 border-t border-border" />
        </div>

        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={handleGoogle}
        >
          Continuer avec Google
        </Button>

        <p className="text-center text-xs text-muted-foreground">
          {mode === "signup" ? (
            <>
              Déjà inscrit ?{" "}
              <Link href="/connexion" className="font-semibold text-primary hover:underline">
                Se connecter
              </Link>
            </>
          ) : (
            <>
              Nouveau sur IziBooster ?{" "}
              <Link href="/inscription" className="font-semibold text-primary hover:underline">
                Créer un compte
              </Link>
            </>
          )}
        </p>

        <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
          <ShieldCheck className="size-3.5 text-emerald-600" />
          Connexion sécurisée Supabase Auth
        </p>
      </CardContent>
    </Card>
  );
}
