import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { CardSection } from "@/components/ui/card-section";
import { getPseudonymId } from "@/lib/feeling-data";
import { CONSENTEMENT_RESSENTI_TEXTE } from "@/lib/legal";
import { requireRole } from "@/lib/session";

import { ConsentForm } from "./consent-form";

export default function ConsentementPage() {
  return (
    <Suspense>
      <Consentement />
    </Suspense>
  );
}

async function Consentement() {
  await connection();
  const user = await requireRole("PLAYER");
  if (await getPseudonymId(user.id)) redirect("/ressenti");

  return (
    <AppShell back={{ href: "/accueil", label: "Accueil" }}>
      <h1>Ton suivi, ton accord</h1>
      <CardSection>
        {CONSENTEMENT_RESSENTI_TEXTE.map((phrase) => (
          <p key={phrase} className="text-sm leading-[21px]">
            {phrase}
          </p>
        ))}
      </CardSection>
      <ConsentForm />
      <Link href="/accueil" className="flex min-h-11 items-center justify-center text-sm font-semibold text-link">
        Plus tard
      </Link>
    </AppShell>
  );
}
