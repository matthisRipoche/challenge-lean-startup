import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { sessionTitle } from "@/lib/feeling";
import { dayLabel } from "@/lib/format";
import { requireRole } from "@/lib/session";
import { findMySession } from "@/lib/team";

import { PlaySystemForm } from "../play-system-form";

export default function NouveauSystemePage({ params }: { params: Promise<{ sessionId: string }> }) {
  return (
    <Suspense>
      <Nouveau params={params} />
    </Suspense>
  );
}

// EF-64 : réservé au coach, pour un match d'une de ses équipes.
async function Nouveau({ params }: { params: Promise<{ sessionId: string }> }) {
  await connection();
  const { sessionId } = await params;
  const user = await requireRole("COACH");
  const found = await findMySession(user.id, sessionId);
  if (!found || found.session.type !== "MATCH") notFound();
  const { session } = found;
  return (
    <AppShell back={{ href: `/calendrier/${session.id}`, label: "Le match" }}>
      <div className="flex flex-col gap-1">
        <h1>Ajouter un système</h1>
        <p className="text-sm text-muted-foreground">
          {sessionTitle(session)} · {dayLabel(session.date)}
        </p>
      </div>
      <PlaySystemForm sessionId={session.id} />
    </AppShell>
  );
}
