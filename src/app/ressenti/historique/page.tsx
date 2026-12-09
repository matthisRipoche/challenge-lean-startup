import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { CRITERION_ICONS } from "@/components/criterion-icon";
import { FeelingFace } from "@/components/feeling-face";
import { TeamSwitcher } from "@/components/team-switcher";
import { CardSection } from "@/components/ui/card-section";
import { getMyFeelings, getMyTeamSessions, type MyFeeling } from "@/lib/feeling-data";
import { CRITERIA, faceLabel, globalMood, moodLabel, sessionTitle, sessionWhen } from "@/lib/feeling";
import { requireRole } from "@/lib/session";

const FOUR_WEEKS = 28 * 24 * 60 * 60 * 1000;

export default function HistoriquePage() {
  return (
    <Suspense>
      <Historique />
    </Suspense>
  );
}

async function Historique() {
  await connection();
  const user = await requireRole("PLAYER");
  const [sessions, feelings] = await Promise.all([getMyTeamSessions(user.id), getMyFeelings(user.id)]);
  const now = new Date();

  // EF-56 : les 4 dernières semaines, la séance la plus récente en premier.
  const rows = sessions
    .filter((s) => s.date.getTime() >= now.getTime() - FOUR_WEEKS)
    .map((s) => ({
      session: s,
      before: feelings.find((f) => f.sessionId === s.id && f.moment === "BEFORE") ?? null,
      after: feelings.find((f) => f.sessionId === s.id && f.moment === "AFTER") ?? null,
    }))
    .filter((r) => r.session.date.getTime() <= now.getTime() || r.before || r.after)
    .sort((a, b) => b.session.date.getTime() - a.session.date.getTime());

  return (
    <AppShell back={{ href: "/ressenti", label: "Mon ressenti" }}>
      <div className="flex flex-col gap-1">
        <h1>Ton historique</h1>
        <p className="text-sm text-muted-foreground">Les 4 dernières semaines, avant et après chaque séance.</p>
      </div>
      <TeamSwitcher userId={user.id} />
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">Rien pour l&apos;instant. Ton premier ressenti apparaîtra ici.</p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {rows.map(({ session, before, after }) => (
            <li key={session.id}>
              <CardSection className="gap-2.5">
                <div className="flex flex-col">
                  <span className="font-semibold">{sessionTitle(session)}</span>
                  <span className="text-xs text-muted-foreground first-letter:uppercase">{sessionWhen(session.date, now)}</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <Cell title="Avant" feeling={before} />
                  <Cell title="Après" feeling={after} />
                </div>
              </CardSection>
            </li>
          ))}
        </ul>
      )}
    </AppShell>
  );
}

function Cell({ title, feeling }: { title: string; feeling: MyFeeling | null }) {
  if (!feeling) {
    return (
      <div className="flex min-h-11 flex-col gap-1 rounded-2xl bg-muted/60 p-2.5">
        <span className="text-xs font-semibold text-muted-foreground uppercase">{title}</span>
        <span className="text-sm text-muted-foreground">Pas de ressenti</span>
      </div>
    );
  }
  const mood = globalMood(feeling);
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-muted/60 p-2.5">
      <span className="text-xs font-semibold text-muted-foreground uppercase">{title}</span>
      <span role="img" aria-label={moodLabel(mood)} className="flex items-center gap-2">
        <FeelingFace level={mood} className="size-9" />
      </span>
      <ul className="flex items-center gap-1">
        {CRITERIA.map((criterion) => {
          const Icon = CRITERION_ICONS[criterion];
          return (
            <li key={criterion} role="img" aria-label={faceLabel(criterion, feeling[criterion])} className="flex flex-col items-center gap-0.5">
              <Icon aria-hidden className="size-3 text-muted-foreground" />
              <FeelingFace level={feeling[criterion]} className="size-5" />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
