import { Suspense } from "react";
import type { Metadata } from "next";
import { Rocket } from "lucide-react";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = {
  title: "Inscription",
  description: "Créez votre compte IziBooster et boostez vos réseaux sociaux.",
};

export default function InscriptionPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center gap-6 px-4 py-12 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-xl bg-violet-600 text-white shadow-sm shadow-violet-600/30">
            <Rocket className="size-4.5" />
          </div>
          <span className="text-xl font-extrabold tracking-tight text-[#120d26]">
            Izi<span className="text-violet-600">Booster</span>
          </span>
        </div>

        <Suspense fallback={null}>
          <AuthForm mode="signup" />
        </Suspense>
      </main>
    </div>
  );
}
