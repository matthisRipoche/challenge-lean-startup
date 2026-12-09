import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { CRITERION_ICONS } from "@/components/criterion-icon";
import { FeelingFace } from "@/components/feeling-face";
import { CardSection } from "@/components/ui/card-section";
import { getMyFeelings, type MyFeeling } from "@/lib/feeling-data";
import { CRITERIA, faceLabel, globalMood, moodLabel, parisDay } from "@/lib/feeling";
import { dayLabel } from "@/lib/format";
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
  // EF-56 : les 4 dernières semaines, le jour le plus récent en premier.
  const since = parisDay(new Date(new Date().getTime() - FOUR_WEEKS));
  const rows = (await getMyFeelings(user.id)).filter((f) => f.day >= since);

  return (
    <AppShell back={{ href: "/compte", label: "Mon profil" }}>
      <div className="flex flex-col gap-1">
        <h1>Ton historique</h1>
        <p className="text-sm text-muted-foreground">Les 4 dernières semaines, jour par jour.</p>
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">Rien pour l&apos;instant. Ton premier ressenti apparaîtra ici.</p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {rows.map((feeling) => (
            <li key={feeling.day}>
              <CardSection className="gap-2.5">
                <span className="font-semibold first-letter:uppercase">{dayLabel(new Date(`${feeling.day}T12:00:00Z`))}</span>
                <Cell feeling={feeling} />
              </CardSection>
            </li>
          ))}
        </ul>
      )}
    </AppShell>
  );
}

function Cell({ feeling }: { feeling: MyFeeling }) {
  const mood = globalMood(feeling);
  return (
    <div className="flex items-center justify-between gap-3">
      <span role="img" aria-label={moodLabel(mood)}>
        <FeelingFace level={mood} className="size-10" />
      </span>
      <ul className="flex items-center gap-2">
        {CRITERIA.map((criterion) => {
          const Icon = CRITERION_ICONS[criterion];
          return (
            <li key={criterion} role="img" aria-label={faceLabel(criterion, feeling[criterion])} className="flex flex-col items-center gap-0.5">
              <Icon aria-hidden className="size-3.5 text-muted-foreground" />
              <FeelingFace level={feeling[criterion]} className="size-6" />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
