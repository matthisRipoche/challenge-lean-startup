import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { CoachMood } from "@/components/coach-mood";
import { CRITERION_ICONS } from "@/components/criterion-icon";
import { FeelingFace } from "@/components/feeling-face";
import { CardSection } from "@/components/ui/card-section";
import { CRITERIA, CYCLE_PHASE_LABELS, faceLabel, faceWord, lastDays } from "@/lib/feeling";
import { dayLabel } from "@/lib/format";
import { MoodBars } from "@/components/week";
import { isLowForCoach } from "@/lib/feeling-sharing";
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
  // Une carte sans contenu partagé (ex. cycle partagé sans phase saisie) ne montre rien : on la masque.
  const visibleFeelings = sheet.feelings.filter(
    ({ view, voice }) => view.state === "partage" && (view.globalMood !== undefined || view.detail || view.comment || voice || view.cyclePhase),
  );

  // Même règle que l'accueil : bas si le dernier ressenti partagé a une humeur de 2 ou moins (RG-13).
  const latest = sheet.feelings[0]?.view;
  const low = latest ? isLowForCoach(latest) : false;
  const moods = new Map(visibleFeelings.flatMap(({ day, view }) => (view.state === "partage" && view.globalMood !== undefined ? [[day, view.globalMood] as const] : [])));
  const week = moods.size > 0 ? lastDays(new Date(), 7).map((d) => ({ ...d, mood: moods.get(d.day) })) : null;

  return (
    <AppShell back={{ href: "/accueil", label: "Équipe" }}>
      <div className="flex items-center gap-3.5">
        <span
          aria-hidden
          className={`flex size-16 shrink-0 items-center justify-center rounded-full text-2xl font-bold ${low ? "bg-destructive-bright text-white" : "bg-primary text-primary-foreground"}`}
        >
          {sheet.firstName.charAt(0)}
        </span>
        <div className="flex flex-col items-start gap-1">
          <h1>{sheet.firstName}</h1>
          {low && <span className="rounded-full bg-[#ffe3ec] px-2.5 py-1 text-[11px] font-semibold text-[#a3123f]">À surveiller</span>}
        </div>
      </div>

      {week && (
        <CardSection aria-label="Humeur sur 7 jours">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold">Humeur sur 7 jours</h2>
            <span className="text-xs text-muted-foreground">haut = en forme</span>
          </div>
          <MoodBars days={week} />
        </CardSection>
      )}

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
            {visibleFeelings.map(({ day, at, view, voice }) => (
              <li key={day} className="flex flex-col gap-2 rounded-2xl bg-muted/60 p-3">
                <span className="text-xs font-semibold text-muted-foreground first-letter:uppercase">{dayLabel(at)}</span>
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
      <p className="text-center text-xs leading-[17px] text-muted-foreground">
        Lucidd ne pose pas de diagnostic. Si un joueur va vraiment mal, oriente-le vers un professionnel ou le <b>3114</b>.
      </p>
    </AppShell>
  );
}
