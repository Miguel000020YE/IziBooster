import { Suspense } from "react";
import type { Metadata } from "next";
import { Footer } from "@/components/footer";
import { NavbarServer } from "@/components/navbar-server";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = {
  title: "Connexion",
  description: "Connectez-vous à votre espace client IziBooster.",
};

export default function ConnexionPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <NavbarServer />
      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <Suspense fallback={null}>
          <AuthForm mode="login" />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
