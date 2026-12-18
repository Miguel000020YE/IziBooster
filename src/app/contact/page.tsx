import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Clock, Mail, MessageSquare, ShieldCheck } from "lucide-react";
import { ContactForm } from "@/components/contact/contact-form";
import { Footer } from "@/components/footer";
import { NavbarServer } from "@/components/navbar-server";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getCurrentUserWithProfile } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Contacter le support",
  description:
    "Contactez directement l'équipe IziBooster pour toute question sur vos commandes, recharges ou partenariats.",
};

export default async function ContactPage() {
  const session = await getCurrentUserWithProfile();
  const defaultName = session.profile?.full_name ?? "";
  const defaultEmail = session.profile?.email ?? session.user?.email ?? "";

  return (
    <div className="flex min-h-screen flex-col">
      <NavbarServer />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 pt-8 pb-24 sm:px-6 sm:pt-10 lg:pb-10">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href={session.user ? "/more" : "/"}
              className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-violet-700 hover:underline dark:text-violet-300"
            >
              <ArrowLeft className="size-3.5" />
              {session.user ? "Retour à Plus" : "Retour à l'accueil"}
            </Link>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Contacter l&apos;équipe IziBooster
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Une question sur une commande, un dépôt ou un service ? Envoyez-nous un message directement ici.
            </p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <MessageSquare className="size-5 text-violet-600" />
                Envoyer un message
              </CardTitle>
              <CardDescription>
                Votre message arrive directement dans notre boîte de réception et vous recevrez la réponse par e-mail.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ContactForm
                defaultName={defaultName}
                defaultEmail={defaultEmail}
              />
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Mail className="size-4 text-violet-600" />
                  E-mail direct
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs text-muted-foreground">
                <p>Vous pouvez aussi écrire directement depuis votre messagerie :</p>
                <a
                  href="mailto:roblonde@izibooster.site"
                  className="inline-block font-semibold text-violet-700 hover:underline dark:text-violet-300"
                >
                  roblonde@izibooster.site
                </a>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Clock className="size-4 text-violet-600" />
                  Délai de réponse
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs text-muted-foreground">
                <p>
                  Notre équipe répond généralement sous <strong>moins de 24 heures</strong> (7j/7 pour les urgences de paiement ou de livraison).
                </p>
                <p className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
                  <ShieldCheck className="size-4 shrink-0" />
                  Pensez à indiquer votre référence de commande si applicable.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
