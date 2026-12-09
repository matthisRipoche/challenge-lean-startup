import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { sessionMeta } from "@/components/attendance-ui";
import { getCallupEditor } from "@/lib/callups-data";
import { sessionTitle } from "@/lib/feeling";
import { dayLabel } from "@/lib/format";
import { getCoachSessionTeam } from "@/lib/team";

import { CallupsForm } from "./callups-form";

export default function ConvocationsPage({ params }: PageProps<"/convocations/[sessionId]">) {
  return (
    <Suspense>
      <Convocations params={params} />
    </Suspense>
  );
}

async function Convocations({ params }: { params: PageProps<"/convocations/[sessionId]">["params"] }) {
  await connection();
  const { sessionId } = await params;
  // Coach de l'équipe seulement (un joueur est renvoyé à l'accueil). Un match d'une autre équipe : 404.
  const { team } = await getCoachSessionTeam(sessionId);
  if (!team) notFound();
  const editor = await getCallupEditor(team.id, sessionId);
  if (!editor) notFound();
  const { session } = editor;

  return (
    <AppShell back={{ href: `/calendrier/${session.id}`, label: "Match" }}>
      <header className="flex flex-col gap-1 rounded-[20px] bg-foreground p-4 text-background">
        <span className="text-xs leading-4 font-semibold tracking-[0.04em] text-secondary uppercase">Convocations · {dayLabel(session.date)}</span>
        <h1 className="text-2xl leading-8">{sessionTitle(session)}</h1>
        <span className="text-[13px] leading-[18px] opacity-80">{sessionMeta(session)}</span>
      </header>
      <CallupsForm sessionId={session.id} published={editor.published} players={editor.players} />
    </AppShell>
  );
}
