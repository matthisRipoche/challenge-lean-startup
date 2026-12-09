import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AuthShell } from "@/components/auth-shell";
import { getAccessStatus } from "@/lib/access";
import { db } from "@/lib/db";
import { ACCORD_PARENTAL_TEXTE } from "@/lib/legal";
import { getSessionUser } from "@/lib/session";

import { ParentalConsentForm } from "./parental-consent-form";

export default function AccordParentalPage() {
  return (
    <Suspense>
      <AccordParental />
    </Suspense>
  );
}

async function AccordParental() {
  const user = await getSessionUser();
  if (!user) redirect("/connexion");

  const consent = await db.parentalConsent.findUnique({
    where: { userId: user.id },
    select: { grantedAt: true },
  });
  // Majeur, ou accord déjà donné : rien à faire ici.
  if (getAccessStatus(user, consent) === "ok") redirect("/accueil");

  return (
    <AuthShell>
      <div className="flex flex-col gap-2">
        <h1>Accord d&apos;un parent</h1>
        <p className="text-sm text-muted-foreground">
          Tu as moins de 18 ans. Un parent doit donner son accord avant que tu utilises l&apos;appli.
        </p>
      </div>
      <ParentalConsentForm texte={ACCORD_PARENTAL_TEXTE} />
    </AuthShell>
  );
}
