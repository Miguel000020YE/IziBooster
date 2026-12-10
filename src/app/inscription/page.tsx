import { Suspense } from "react";
import type { Metadata } from "next";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { NavbarServer } from "@/components/navbar-server";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = {
  title: "Inscription",
  description: "Créez votre compte IziBooster et boostez vos réseaux sociaux.",
};

export default function InscriptionPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Suspense fallback={<Navbar />}>
        <NavbarServer />
      </Suspense>
      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <Suspense fallback={null}>
          <AuthForm mode="signup" />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
