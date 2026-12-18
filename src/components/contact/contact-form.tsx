"use client";

import * as React from "react";
import { CheckCircle2, Loader2, Mail, Send } from "lucide-react";
import { useAppPreferences } from "@/components/providers/app-preferences";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface ContactFormProps {
  defaultName?: string;
  defaultEmail?: string;
  compact?: boolean;
  onSuccess?: () => void;
}

export function ContactForm({
  defaultName = "",
  defaultEmail = "",
  compact = false,
  onSuccess,
}: ContactFormProps) {
  const { locale } = useAppPreferences();
  const isFr = locale === "fr";

  const [name, setName] = React.useState(defaultName);
  const [email, setEmail] = React.useState(defaultEmail);
  const [subject, setSubject] = React.useState("");
  const [orderIds, setOrderIds] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [website, setWebsite] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [sentInfo, setSentInfo] = React.useState<{
    ticketCreated?: boolean;
  } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setError(null);
    setSentInfo(null);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          subject,
          orderIds,
          message,
          website,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        ticketCreated?: boolean;
        error?: string;
      };

      if (!res.ok) {
        setError(
          data.error ||
            (isFr
              ? "Impossible d'envoyer votre message pour le moment."
              : "Unable to send your message right now.")
        );
        return;
      }

      setSubject("");
      setOrderIds("");
      setMessage("");
      setSentInfo({ ticketCreated: Boolean(data.ticketCreated) });
      onSuccess?.();
    } catch {
      setError(
        isFr
          ? "Erreur réseau. Vérifiez votre connexion."
          : "Network error. Please check your connection."
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className={compact ? "space-y-3" : "space-y-4"}>
      {/* Honeypot anti-spam caché */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        className="hidden"
        aria-hidden="true"
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={compact ? "modal-contact-name" : "contact-name"}>
            {isFr ? "Votre nom (optionnel)" : "Your name (optional)"}
          </Label>
          <Input
            id={compact ? "modal-contact-name" : "contact-name"}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={isFr ? "Ex : Jean Dupont" : "Ex: John Doe"}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={compact ? "modal-contact-email" : "contact-email"}>
            {isFr ? "Votre adresse e-mail" : "Your email address"}
          </Label>
          <Input
            id={compact ? "modal-contact-email" : "contact-email"}
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="vous@exemple.com"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={compact ? "modal-contact-subject" : "contact-subject"}>
            {isFr ? "Sujet" : "Subject"}
          </Label>
          <Input
            id={compact ? "modal-contact-subject" : "contact-subject"}
            required
            minLength={3}
            maxLength={160}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder={
              isFr
                ? "Ex : Question sur un dépôt ou une commande"
                : "Ex: Question about a deposit or order"
            }
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={compact ? "modal-contact-order" : "contact-order"}>
            {isFr
              ? "Référence de commande (optionnel)"
              : "Order ID (optional)"}
          </Label>
          <Input
            id={compact ? "modal-contact-order" : "contact-order"}
            value={orderIds}
            onChange={(e) => setOrderIds(e.target.value)}
            placeholder="Ex : a1b2c3d4"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={compact ? "modal-contact-message" : "contact-message"}>
          Message
        </Label>
        <Textarea
          id={compact ? "modal-contact-message" : "contact-message"}
          required
          minLength={5}
          maxLength={4000}
          rows={compact ? 4 : 5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={
            isFr
              ? "Expliquez votre demande en détail..."
              : "Describe your request in detail..."
          }
        />
      </div>

      {error && (
        <p className="rounded-xl border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive">
          {error}
        </p>
      )}

      {sentInfo && (
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-3 text-xs text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
          <div className="space-y-0.5">
            <p className="font-semibold">
              {isFr
                ? "Message envoyé avec succès à notre équipe !"
                : "Message sent successfully to our team!"}
            </p>
            <p className="opacity-90">
              {isFr
                ? `Nous vous répondrons rapidement par e-mail.${
                    sentInfo.ticketCreated
                      ? " Un ticket a également été enregistré dans votre espace."
                      : ""
                  }`
                : `We will reply shortly by email.${
                    sentInfo.ticketCreated
                      ? " A support ticket has also been logged in your account."
                      : ""
                  }`}
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <a
          href="mailto:roblonde@izibooster.site"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-700 hover:underline dark:text-violet-300"
        >
          <Mail className="size-3.5" />
          roblonde@izibooster.site
        </a>

        <Button type="submit" disabled={sending} className="gap-2">
          {sending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Send className="size-4" />
          )}
          {isFr ? "Envoyer le message" : "Send message"}
        </Button>
      </div>
    </form>
  );
}
