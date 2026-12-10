import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { AuthShell } from "@/components/auth-shell";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CGU_TEXTE } from "@/lib/legal";

import { SignUpForm } from "./sign-up-form";

export default function InscriptionPage() {
  return (
    <AuthShell logo={false}>
      <div className="flex flex-col gap-4">
        <Link
          href="/connexion"
          aria-label="Retour à la connexion"
          className={cn(buttonVariants({ variant: "ghost", size: "icon-lg" }), "size-11 rounded-full bg-card hover:bg-border")}
        >
          <ArrowLeft aria-hidden className="size-5" />
        </Link>
        <div className="flex flex-col gap-2">
          <h1>
            Crée ton <span className="accent">compte</span>
          </h1>
          <p className="text-sm text-muted-foreground">Ensuite, tu rejoins ton équipe ou tu la crées.</p>
        </div>
      </div>
      <SignUpForm cguTexte={CGU_TEXTE} />
    </AuthShell>
  );
}
