import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { buttonVariants } from "@/components/ui/button";
import { CardLink } from "@/components/card-link";
import { SafetyNetCard } from "@/components/safety-net-card";
import { CardSection } from "@/components/ui/card-section";
import { getCycleEnabled, getMyFeelings } from "@/lib/feeling-data";
import { suggestCards } from "@/lib/knowledge-cards";
import { showSafetyNet } from "@/lib/safety-net";
import { momentFromSlug } from "@/lib/feeling";
import { requireRole } from "@/lib/session";
import { findMySession } from "@/lib/team";

export default function MerciPage({ params }: { params: Promise<{ sessionId: string; moment: string }> }) {
  return (
    <Suspense>
      <Merci params={params} />
    </Suspense>
  );
}

async function Merci({ params }: { params: Promise<{ sessionId: string; moment: string }> }) {
  await connection();
  const { sessionId, moment: slug } = await params;
  const user = await requireRole("PLAYER");
  const moment = momentFromSlug(slug);
  if (!moment) notFound();
  if (!(await findMySession(user.id, sessionId))) notFound();

  // EF-71, EF-80 : calculés côté serveur sur les ressentis du joueur connecté. Rien dans l'URL.
  const [feelings, cycleEnabled] = await Promise.all([getMyFeelings(user.id), getCycleEnabled(user.id)]);
  const current = feelings.find((f) => f.sessionId === sessionId && f.moment === moment);
  const suggestions = current ? suggestCards(current, cycleEnabled) : [];
  const net = showSafetyNet(feelings);

  return (
    <AppShell>
      <div className="flex flex-col items-start gap-2.5 rounded-[20px] bg-foreground p-5 text-background">
        <h1>C&apos;est noté, {user.name}.</h1>
        <p className="text-sm leading-[21px]">
          {moment === "BEFORE" ? "Ton ressenti reste privé, sauf ce que tu partages. Bonne séance." : "Ton ressenti reste privé, sauf ce que tu partages. Bien joué d'avoir pris le temps."}
        </p>
      </div>
      {net && <SafetyNetCard />}
      {suggestions.length > 0 && (
        <CardSection aria-label="Pour t'aider">
          <h2 className="text-base font-semibold">Pour t&apos;aider</h2>
          {suggestions.map((card) => (
            <CardLink key={card.slug} card={card} />
          ))}
        </CardSection>
      )}
      <div className="mt-auto flex flex-col gap-2.5">
        <Link href={`/ressenti/${sessionId}/${slug}`} className={buttonVariants({ variant: "outline", size: "lg", className: "border-input" })}>
          Modifier mon ressenti
        </Link>
        <Link href={`/calendrier/${sessionId}`} className={buttonVariants({ size: "lg" })}>
          Retour à la séance
        </Link>
      </div>
    </AppShell>
  );
}
