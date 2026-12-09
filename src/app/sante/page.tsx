import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { CoachMood } from "@/components/coach-mood";
import { FeelingFace } from "@/components/feeling-face";
import { TeamSwitcher } from "@/components/team-switcher";
import { CRITERIA, MOOD_WORDS, faceLabel, type Level } from "@/lib/feeling";
import { requireCoachTeam } from "@/lib/team";
import { getTeamHealth, type TeamHealthRow } from "@/lib/team-health";

export default function SantePage() {
  return (
    <Suspense>
      <Sante />
    </Suspense>
  );
}

const averageFormat = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

// Ligne « à surveiller » : ce que le joueur a partagé, rien d'autre.
function alertDetail(row: TeamHealthRow): string {
  const view = row.view;
  if (view.state !== "partage") return "";
  if (view.detail) {
    const low = CRITERIA.filter((c) => view.detail![c] <= 2)
      .slice(0, 2)
      .map((c) => faceLabel(c, view.detail![c]));
    if (low.length > 0) return low.join(" · ");
  }
  return view.detail ? `Humeur : ${MOOD_WORDS[view.globalMood as Level].toLowerCase()}` : "Humeur seule partagée";
}

async function Sante() {
  await connection();
  const { user, team } = await requireCoachTeam();
  const health = await getTeamHealth(team.id);
  if (!health) return null;
  const alerts = health.rows.filter((row) => row.low);
  const others = health.rows.filter((row) => !row.low);

  return (
    <AppShell back={{ href: "/accueil", label: "Accueil" }}>
      <div className="flex flex-col gap-0.5">
        <h1>Santé de l&apos;équipe</h1>
        <p className="text-sm leading-5 text-muted-foreground">
          {health.teamName} · {health.rows.length} joueurs
        </p>
      </div>
      <TeamSwitcher userId={user.id} />

      {health.mood && (
        <section aria-label="Humeur moyenne de l'équipe" className="flex flex-col gap-1.5 rounded-[20px] bg-foreground p-4 text-background">
          <span className="text-xs leading-4 font-semibold tracking-[0.04em] text-secondary uppercase">Humeur moyenne de l&apos;équipe</span>
          <div className="flex min-h-9 items-center gap-3">
            <FeelingFace level={Math.round(health.mood.average) as Level} className="size-[34px]" />
            <span className="text-2xl leading-8 font-bold">
              {averageFormat.format(health.mood.average)}
              <span className="text-sm font-medium text-input"> / 5</span>
            </span>
            <span className="ml-auto text-right text-xs leading-4 text-input">
              {health.mood.players} joueurs
              <br />
              qui partagent leur humeur
            </span>
          </div>
        </section>
      )}

      {alerts.length > 0 && (
        <section aria-labelledby="alertes" className="flex flex-col gap-2">
          <div className="flex h-[18px] items-center gap-2">
            <span aria-hidden className="size-2.5 rounded-full bg-face-1" />
            <h2 id="alertes" className="text-[13px] leading-[18px] font-semibold tracking-[0.04em] uppercase">
              À surveiller
            </h2>
          </div>
          <ul className="flex flex-col gap-2">
            {alerts.map((row) => (
              <li key={row.playerId}>
                <Link
                  href={`/sante/${row.playerId}`}
                  className="flex min-h-[72px] items-center gap-3 rounded-[18px] border-2 border-face-1 bg-card p-3.5"
                >
                  <CoachMood view={row.view} size="size-11" />
                  <span className="flex grow flex-col gap-0.5">
                    <span className="text-[17px] leading-[23px] font-semibold">
                      {row.firstName} <span className="text-[13px] font-medium text-muted-foreground">· bas</span>
                    </span>
                    <span className="text-[13px] leading-[18px] text-muted-foreground">{alertDetail(row)}</span>
                  </span>
                  <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="equipe" className="flex flex-col gap-2">
        <h2 id="equipe" className="text-[13px] leading-[18px] font-semibold tracking-[0.04em] text-muted-foreground uppercase">
          Toute l&apos;équipe
        </h2>
        <ul className="flex flex-col rounded-[18px] bg-card px-3.5 py-1">
          {others.map((row) => (
            <li key={row.playerId} className="border-b border-border last:border-b-0">
              <Link href={`/sante/${row.playerId}`} className="flex min-h-[52px] items-center gap-3">
                <span aria-hidden className="flex size-[30px] shrink-0 items-center justify-center rounded-full bg-background text-xs font-bold">
                  {row.firstName.charAt(0)}
                </span>
                <span className="grow text-[15px] leading-[21px] font-medium">{row.firstName}</span>
                <CoachMood view={row.view} />
                <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <p className="text-center text-xs leading-[17px] text-muted-foreground">
        Tu vois seulement ce que chaque joueur choisit de partager. Le reste reste privé.
      </p>
    </AppShell>
  );
}
