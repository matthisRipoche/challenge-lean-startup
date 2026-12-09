import { LifeBuoy } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { getCycleEnabled, getMyFeelings, getMySession, getPseudonymId } from "@/lib/feeling-data";
import { momentFromSlug, sessionTitle, sessionWhen } from "@/lib/feeling";
import { requireRole } from "@/lib/session";
import { getSharing, sharingSummary } from "@/lib/sharing";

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

  const [session, feelings, cycleEnabled, sharing] = await Promise.all([
    getMySession(user.id, sessionId),
    getMyFeelings(user.id),
    getCycleEnabled(user.id),
    getSharing(user.id),
  ]);
  if (!session) notFound();
  const existing = feelings.find((f) => f.sessionId === session.id && f.moment === moment);
  const now = new Date();
  const title = sessionTitle(session);

  return (
    <AppShell back={{ href: "/ressenti", label: "Mon ressenti" }}>
      <div className="flex flex-col gap-1">
        <h1>{moment === "BEFORE" ? "Comment tu te sens ?" : "Comment c'était ?"}</h1>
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
