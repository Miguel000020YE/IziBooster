"use client";

import * as React from "react";
import Link from "next/link";
import { Loader2, Mail, ShieldCheck, Sparkles, User } from "lucide-react";
import { GoogleAuthButton } from "@/components/auth/google-button";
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

  const supabaseReady = isSupabaseConfigured();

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
        let referralCode: string | undefined;
        try {
          referralCode = localStorage.getItem("izibooster_ref") ?? undefined;
        } catch {
          referralCode = undefined;
        }

        const res = await fetch("/api/auth/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: cleanEmail,
            password,
            fullName: fullName.trim() || undefined,
            referralCode,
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
            "Compte créé, mais connexion automatique impossible. Cliquez sur « Déjà client »."
          );
          return;
        }

        onOpenChange(false);
        onAuthenticated();
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (signInError) {
          setError("Email ou mot de passe incorrect.");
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Sparkles className="size-4 text-primary" />
          {title}
        </DialogTitle>
        <DialogDescription>
          Connexion rapide sans confirmation email — continuez votre commande immédiatement.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-3.5">
        <GoogleAuthButton
          nextPath="/#commander"
          disabled={loading}
          onError={(msg) => setError(msg)}
        />

        <div className="flex items-center gap-3 py-1 text-xs text-muted-foreground">
          <div className="h-px flex-1 bg-border" />
          <span>ou par email</span>
          <div className="h-px flex-1 bg-border" />
        </div>

        <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1 text-xs font-semibold">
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
              <Label htmlFor="express-name">Nom complet (optionnel)</Label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" />
                <Input
                  id="express-name"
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

          <Button type="submit" className="w-full" size="lg" disabled={loading}>
            {loading && <Loader2 className="mr-2 size-4 animate-spin" />}
            {mode === "signup"
              ? "Créer mon compte & Commander"
              : "Se connecter & Commander"}
          </Button>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
            <ShieldCheck className="size-3.5 text-emerald-600" />
            Aucun mot de passe de vos réseaux sociaux requis
          </p>

          <p className="text-center text-[10px] leading-relaxed text-muted-foreground">
            En continuant, vous acceptez nos{" "}
            <Link
              href="/conditions-utilisation"
              className="font-medium text-violet-700 hover:underline"
            >
              Conditions d&apos;utilisation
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
        </form>
      </div>
    </Dialog>
  );
}
