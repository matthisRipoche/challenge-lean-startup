import { LifeBuoy } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { getCycleEnabled, getMyFeelings, getPseudonymId } from "@/lib/feeling-data";
import { momentFromSlug, sessionTitle, sessionWhen } from "@/lib/feeling";
import { requireRole } from "@/lib/session";
import { getSharing, sharingSummary } from "@/lib/sharing";
import { findMySession } from "@/lib/team";

import { FeelingForm } from "./feeling-form";

export default function FeelingPage({ params }: { params: Promise<{ sessionId: string; moment: string }> }) {
  return (
    <Suspense>
      <Feeling params={params} />
    </Suspense>
  );
}

async function Feeling({ params }: { params: Promise<{ sessionId: string; moment: string }> }) {
  await connection();
  const { sessionId, moment: slug } = await params;
  const moment = momentFromSlug(slug);
  const user = await requireRole("PLAYER");
  if (!moment) notFound();
  if (!(await getPseudonymId(user.id))) redirect("/consentement-ressenti");

  const found = await findMySession(user.id, sessionId);
  if (!found) notFound();
  const { session, team } = found;
  // Le rappel « Ton coach voit » suit l'équipe de la séance, pas l'équipe affichée (RG-11).
  const [feelings, cycleEnabled, sharing] = await Promise.all([getMyFeelings(user.id), getCycleEnabled(user.id), getSharing(user.id, team.id)]);
  const existing = feelings.find((f) => f.sessionId === session.id && f.moment === moment);
  const now = new Date();
  const title = sessionTitle(session);

  return (
    <AppShell back={{ href: `/calendrier/${session.id}`, label: "La séance" }}>
      <div className="flex flex-col gap-1">
        <h1>
          {moment === "BEFORE" ? "Comment tu te " : "Comment "}
          <span className="accent">{moment === "BEFORE" ? "sens" : "c'était"}</span> ?
        </h1>
        <p className="text-sm text-muted-foreground">
          {title} · {sessionWhen(session.date, now)}
        </p>
      </div>
      <FeelingForm
        sessionId={session.id}
        moment={moment}
        initial={existing ? { fatigue: existing.fatigue, pain: existing.pain, stress: existing.stress, motivation: existing.motivation, sleep: existing.sleep } : {}}
        initialComment={existing?.comment ?? ""}
        initialCycle={existing?.cyclePhase ?? null}
        initialVoice={existing?.voice ?? null}
        cycleEnabled={cycleEnabled}
        sharedSummary={sharingSummary(sharing)}
      />
      <Link href="/ressources" className="flex min-h-11 items-center justify-center gap-2 text-sm font-semibold text-link hover:text-link-hover">
        <LifeBuoy aria-hidden className="size-4" />
        Ça ne va pas
      </Link>
    </AppShell>
  );
}
