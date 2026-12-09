import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { CoachMood } from "@/components/coach-mood";
import { CRITERION_ICONS } from "@/components/criterion-icon";
import { FeelingFace } from "@/components/feeling-face";
import { CardSection } from "@/components/ui/card-section";
import { CRITERIA, CYCLE_PHASE_LABELS, faceLabel, faceWord, sessionWhen } from "@/lib/feeling";
import { requireCoachTeam } from "@/lib/team";
import { getPlayerSheet } from "@/lib/team-health";
import { voiceDuration } from "@/lib/voice";

type Params = { params: Promise<{ playerId: string }> };

export default function PlayerSheetPage({ params }: Params) {
  return (
    <Suspense>
      <PlayerSheetScreen params={params} />
    </Suspense>
  );
}

async function PlayerSheetScreen({ params }: Params) {
  await connection();
  const { playerId } = await params;
  const { team } = await requireCoachTeam();
  const sheet = await getPlayerSheet(team.id, playerId);
  if (!sheet) notFound();
  const now = new Date();
  // Une carte sans contenu partagé (ex. cycle partagé sans phase saisie) ne montre rien : on la masque.
  const visibleFeelings = sheet.feelings.filter(
    ({ view, voice }) => view.state === "partage" && (view.globalMood !== undefined || view.detail || view.comment || voice || view.cyclePhase),
  );

  return (
    <AppShell back={{ href: "/sante", label: "Santé de l'équipe" }}>
      <h1>{sheet.firstName}</h1>

      <CardSection>
        <h2 className="text-base font-semibold">Ressenti</h2>
        {!sheet.shared ? (
          <p className="flex flex-wrap items-center gap-2 text-sm leading-[21px] text-muted-foreground">
            <CoachMood view={{ state: "non-partage" }} />
            {sheet.firstName} ne partage pas son ressenti avec toi.
          </p>
        ) : visibleFeelings.length === 0 ? (
          <p className="flex flex-wrap items-center gap-2 text-sm leading-[21px] text-muted-foreground">
            <CoachMood view={{ state: "pas-de-reponse" }} />
            Rien à voir pour l&apos;instant.
          </p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {visibleFeelings.map(({ moment, at, view, voice }) => (
              <li key={`${moment}-${at.getTime()}`} className="flex flex-col gap-2 rounded-2xl bg-muted/60 p-3">
                <span className="text-xs font-semibold text-muted-foreground uppercase">
                  {moment === "BEFORE" ? "Avant la séance" : "Après la séance"} · <span className="normal-case first-letter:uppercase">{sessionWhen(at, now)}</span>
                </span>
                {view.state === "partage" && (
                  <>
                    {view.globalMood !== undefined && (
                      <div className="flex items-center gap-2">
                        <CoachMood view={view} size="size-9" />
                      </div>
                    )}
                    {view.detail && (
                      <ul className="flex flex-col gap-1.5">
                        {CRITERIA.map((criterion) => {
                          const Icon = CRITERION_ICONS[criterion];
                          const value = view.detail![criterion];
                          return (
                            <li key={criterion} role="img" aria-label={faceLabel(criterion, value)} className="flex min-h-8 items-center gap-2 text-sm">
                              <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                              <span className="grow">{faceWord(criterion, value)}</span>
                              <FeelingFace level={value} className="size-6" />
                            </li>
                          );
                        })}
                      </ul>
                    )}
                    {view.comment && <p className="text-sm leading-[21px]">« {view.comment} »</p>}
                    {voice && (
                      <audio
                        controls
                        preload="none"
                        src={`/ressenti/vocal/${voice.id}`}
                        aria-label={`Note vocale de ${sheet.firstName}, ${voiceDuration(voice.seconds)}`}
                        className="h-11 w-full"
                      />
                    )}
                    {view.cyclePhase && <p className="text-sm text-muted-foreground">Cycle : {CYCLE_PHASE_LABELS[view.cyclePhase].toLowerCase()}</p>}
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardSection>

      <p className="text-center text-xs leading-[17px] text-muted-foreground">Stats et présences : à venir.</p>
    </AppShell>
  );
}
