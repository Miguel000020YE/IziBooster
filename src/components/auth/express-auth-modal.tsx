"use client";

import * as React from "react";
import { Loader2, Mail, ShieldCheck, Sparkles, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

interface ExpressAuthModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAuthenticated: () => void;
  title?: string;
}

export function ExpressAuthModal({
  open,
  onOpenChange,
  onAuthenticated,
  title = "Finalisez votre commande en 20 secondes",
}: ExpressAuthModalProps) {
  const [mode, setMode] = React.useState<"signup" | "login">("signup");
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [info, setInfo] = React.useState<string | null>(null);

  const supabaseReady = isSupabaseConfigured();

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
        let referralCode: string | undefined;
        try {
          referralCode = localStorage.getItem("izibooster_ref") ?? undefined;
        } catch {
          referralCode = undefined;
        }

        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              referral_code: referralCode,
            },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
          },
        });

        if (signUpError) {
          setError(signUpError.message);
          return;
        }

        if (data.session) {
          onOpenChange(false);
          onAuthenticated();
        } else {
          setInfo(
            "Compte créé ! Vérifiez votre boîte email pour confirmer votre adresse puis revenez valider votre commande."
          );
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (signInError) {
          setError("Identifiants incorrects ou compte non confirmé.");
          return;
        }

        onOpenChange(false);
        onAuthenticated();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erreur d'authentification."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setError(null);
    if (!supabaseReady) {
      setError(
        "Supabase n'est pas configuré (variables NEXT_PUBLIC_SUPABASE_* manquantes dans Vercel ou .env.local)."
      );
      return;
    }
    const supabase = createClient();
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/`,
      },
    });
    if (oauthError) {
      setError(oauthError.message);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Sparkles className="size-4 text-primary" />
          {title}
        </DialogTitle>
        <DialogDescription>
          Votre panier est sauvegardé automatiquement pendant la connexion.
        </DialogDescription>
      </DialogHeader>

      <div className="mb-4 grid grid-cols-2 gap-1 rounded-lg bg-muted p-1 text-xs font-semibold">
        <button
          type="button"
          onClick={() => {
            setMode("signup");
            setError(null);
          }}
          className={`rounded-md py-1.5 transition-colors ${
            mode === "signup"
              ? "bg-background text-foreground shadow-xs"
              : "text-muted-foreground"
          }`}
        >
          Inscription express
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("login");
            setError(null);
          }}
          className={`rounded-md py-1.5 transition-colors ${
            mode === "login"
              ? "bg-background text-foreground shadow-xs"
              : "text-muted-foreground"
          }`}
        >
          Déjà client
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {mode === "signup" && (
          <div className="space-y-1.5">
            <Label htmlFor="express-name">Nom complet</Label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" />
              <Input
                id="express-name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ex: Moussa Diop"
                className="pl-9"
              />
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="express-email">Adresse email</Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" />
            <Input
              id="express-email"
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
          <Label htmlFor="express-password">Mot de passe</Label>
          <Input
            id="express-password"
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
          {mode === "signup"
            ? "Créer mon compte & Commander"
            : "Se connecter & Commander"}
        </Button>

        <div className="relative py-1 text-center text-xs text-muted-foreground">
          <span className="bg-card px-2">ou</span>
          <div className="absolute inset-x-0 top-1/2 -z-10 border-t border-border" />
        </div>

        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={handleGoogleLogin}
        >
          Continuer avec Google
        </Button>

        <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
          <ShieldCheck className="size-3.5 text-emerald-600" />
          Aucun mot de passe de vos réseaux sociaux requis
        </p>
      </form>
    </Dialog>
  );
}
