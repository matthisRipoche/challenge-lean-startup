import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight, History, Lightbulb, LifeBuoy } from "lucide-react";
import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { TeamSwitcher } from "@/components/team-switcher";
import { CardSection } from "@/components/ui/card-section";
import { getMyFeelings, getMyTeamSessions, getPseudonymId } from "@/lib/feeling-data";
import { pickSessionForFeeling, sessionTitle, sessionWhen, slugFromMoment, type FeelingMomentValue } from "@/lib/feeling";
import { requireRole } from "@/lib/session";

export default function RessentiPage() {
  return (
    <Suspense>
      <Ressenti />
    </Suspense>
  );
}

async function Ressenti() {
  await connection();
  const user = await requireRole("PLAYER");
  if (!(await getPseudonymId(user.id))) redirect("/consentement-ressenti");
  const [sessions, feelings] = await Promise.all([getMyTeamSessions(user.id), getMyFeelings(user.id)]);
  const now = new Date();

  const moments: { moment: FeelingMomentValue; title: string; empty: string }[] = [
    { moment: "BEFORE", title: "Avant la séance", empty: "Rien de prévu pour le moment." },
    { moment: "AFTER", title: "Après la séance", empty: "Ton dernier ressenti d'après est fait." },
  ];

  return (
    <AppShell back={{ href: "/accueil", label: "Accueil" }}>
      <div className="flex flex-col gap-1">
        <h1>Ton ressenti</h1>
        <p className="text-sm text-muted-foreground">30 secondes. Ça reste privé, sauf ce que tu choisis de partager.</p>
      </div>
      <TeamSwitcher userId={user.id} />

      <div className="flex flex-col gap-2.5">
        {moments.map(({ moment, title, empty }) => {
          const id = pickSessionForFeeling(sessions, feelings, now, moment);
          const session = sessions.find((s) => s.id === id);
          if (!session) {
            return (
              <CardSection key={moment}>
                <span className="font-semibold">{title}</span>
                <span className="text-sm text-muted-foreground">{empty}</span>
              </CardSection>
            );
          }
          return (
            <CardSection key={moment}>
              <Link href={`/ressenti/${session.id}/${slugFromMoment(moment)}`} className="flex min-h-11 items-center justify-between gap-3">
                <span className="flex flex-col">
                  <span className="font-semibold">{title}</span>
                  <span className="text-sm">{sessionTitle(session)}</span>
                  <span className="text-sm text-muted-foreground">{sessionWhen(session.date, now)}</span>
                </span>
                <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
              </Link>
            </CardSection>
          );
        })}
      </div>

      <CardSection>
        <Link href="/ressenti/historique" className="flex min-h-11 items-center gap-3 font-semibold">
          <History aria-hidden className="size-5 text-primary" />
          Mon historique
          <ChevronRight aria-hidden className="ml-auto size-5 text-muted-foreground" />
        </Link>
        <Link href="/conseils" className="flex min-h-11 items-center gap-3 font-semibold">
          <Lightbulb aria-hidden className="size-5 text-primary" />
          Conseils
          <ChevronRight aria-hidden className="ml-auto size-5 text-muted-foreground" />
        </Link>
        <Link href="/ressources" className="flex min-h-11 items-center gap-3 font-semibold">
          <LifeBuoy aria-hidden className="size-5 text-primary" />
          Ça ne va pas
          <ChevronRight aria-hidden className="ml-auto size-5 text-muted-foreground" />
        </Link>
      </CardSection>
    </AppShell>
  );
}
