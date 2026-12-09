import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { sessionTitle } from "@/lib/feeling";
import { dayLabel } from "@/lib/format";
import { getEntryScreen } from "@/lib/stat-entry-data";
import { getCoachSessionTeam } from "@/lib/team";

import { EntryClient } from "./entry-client";

export default function SaisiePage({ params }: PageProps<"/saisie/[sessionId]">) {
  return (
    <Suspense>
      <Saisie params={params} />
    </Suspense>
  );
}

// EF-30, EF-31 : saisie rapide par boutons. Coach de l'équipe seulement ; un match d'une autre équipe : 404.
async function Saisie({ params }: { params: PageProps<"/saisie/[sessionId]">["params"] }) {
  await connection();
  const { sessionId } = await params;
  const { team } = await getCoachSessionTeam(sessionId);
  if (!team) notFound();
  const screen = await getEntryScreen(team.id, sessionId);
  if (!screen) notFound();
  const { session } = screen;

  return (
    <AppShell back={{ href: `/calendrier/${session.id}`, label: "Match" }}>
      <div className="flex flex-col gap-0.5">
        <h1>
          Saisir les <span className="accent">stats</span>
        </h1>
        <p className="text-sm text-muted-foreground">
          {sessionTitle(session)} · {dayLabel(session.date)}
        </p>
      </div>
      <Link href={`/video/${session.id}`} className="flex min-h-11 items-center justify-center text-sm font-semibold text-link hover:text-link-hover">
        Vidéo du match
      </Link>
      <EntryClient
        sessionId={session.id}
        done={session.entryDone}
        types={screen.types}
        players={screen.players}
        actions={screen.actions.map((a) => ({ id: a.id, playerId: a.playerId, statTypeId: a.statTypeId, result: a.result }))}
      />
    </AppShell>
  );
}
