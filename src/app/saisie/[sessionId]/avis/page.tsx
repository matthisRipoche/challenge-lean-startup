import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { sessionTitle } from "@/lib/feeling";
import { dayLabel } from "@/lib/format";
import { getCoachReview, getEntryScreen } from "@/lib/stat-entry-data";
import { getCoachSessionTeam } from "@/lib/team";

import { ReviewForm } from "./review-form";

export default function AvisPage({ params }: PageProps<"/saisie/[sessionId]/avis">) {
  return (
    <Suspense>
      <Avis params={params} />
    </Suspense>
  );
}

// EF-57 : le ressenti d'après-match du coach. Visible de lui seul, aucune page joueur ne le lit.
async function Avis({ params }: { params: PageProps<"/saisie/[sessionId]/avis">["params"] }) {
  await connection();
  const { sessionId } = await params;
  const { team } = await getCoachSessionTeam(sessionId);
  if (!team) notFound();
  const screen = await getEntryScreen(team.id, sessionId);
  if (!screen) notFound();
  const review = await getCoachReview(team.id, sessionId);

  return (
    <AppShell back={{ href: `/saisie/${sessionId}`, label: "Saisie" }}>
      <div className="flex flex-col gap-1">
        <h1>
          Et <span className="accent">toi</span>, coach ?
        </h1>
        <p className="text-sm text-muted-foreground">
          {sessionTitle(screen.session)} · {dayLabel(screen.session.date)}. Privé, rien que pour toi.
        </p>
      </div>
      <ReviewForm sessionId={sessionId} initialRating={review?.rating ?? null} initialComment={review?.comment ?? ""} />
    </AppShell>
  );
}
