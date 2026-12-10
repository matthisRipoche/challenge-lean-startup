import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { MatchHeader } from "@/components/match-header";
import { calendarHref } from "@/lib/attendance";
import { dayKey } from "@/lib/calendar";
import { getCallupEditor } from "@/lib/callups-data";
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
    // Retour à la semaine du match (la page du match, côté coach, renvoie ici : pas de retour vers elle).
    <AppShell back={{ href: calendarHref(dayKey(session.date), null), label: "Agenda" }}>
      <MatchHeader session={session} label="Convocations" />
      <CallupsForm sessionId={session.id} published={editor.published} closed={session.date <= new Date()} players={editor.players} />
    </AppShell>
  );
}
