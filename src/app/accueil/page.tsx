import Image from "next/image";
import { Suspense } from "react";

import { signOutAction } from "@/app/(auth)/connexion/actions";
import { Button } from "@/components/ui/button";
import { requireAccess } from "@/lib/session";

export default function AccueilPage() {
  return (
    <Suspense>
      <Accueil />
    </Suspense>
  );
}

async function Accueil() {
  const user = await requireAccess();

  return (
    <main className="flex flex-1 flex-col bg-background text-foreground">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 pt-5 pb-4">
        <header>
          <Image src="/brand/logo-couleur.svg" alt="LUCIDD" width={96} height={21} unoptimized className="h-auto w-24" />
        </header>
        <div className="flex flex-col gap-1">
          <h1>Salut {user.name}</h1>
          <p className="text-sm text-muted-foreground">{user.role === "COACH" ? "Coach" : "Joueur"}</p>
        </div>
        <section className="rounded-[20px] border border-border bg-card p-4 text-card-foreground">
          <form action={signOutAction}>
            <Button type="submit" variant="outline" size="lg" className="w-full">
              Me déconnecter
            </Button>
          </form>
        </section>
      </div>
    </main>
  );
}
