import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { MatchHeader } from "@/components/match-header";
import { RankingList, shortStat, StatTiles } from "@/components/stats-ui";
import { CardSection } from "@/components/ui/card-section";
import { requireAccess } from "@/lib/session";
import { getEntryProgress } from "@/lib/stat-entry-data";
import { getMatchStats } from "@/lib/stats-data";
import { getMyTeam } from "@/lib/team";

import { ScoreForm } from "./score-form";

const eyebrow = "text-xs leading-4 font-semibold tracking-[0.05em] text-muted-foreground uppercase";

export default function MatchStatsPage({ params }: PageProps<"/stats/match/[sessionId]">) {
  return (
    <Suspense>
      <MatchStats params={params} />
    </Suspense>
  );
}

async function MatchStats({ params }: { params: PageProps<"/stats/match/[sessionId]">["params"] }) {
  await connection();
  const { sessionId } = await params;
  const user = await requireAccess();
  const isCoach = user.role === "COACH";
  const data = await getMatchStats(user.id, isCoach, sessionId);
  if (!data) notFound();
  const session = data.kind === "player" ? data.mine.session : data.session;
  const team = isCoach ? await getMyTeam(user.id) : null;
  const progress = team ? (await getEntryProgress(team.id, [session.id])).get(session.id) : undefined;

  return (
    <AppShell back={isCoach ? { href: "/stats/equipe", label: "Stats de l'équipe" } : { href: "/stats", label: "Mes stats" }}>
      <MatchHeader session={session} label="Stats">
        {data.kind === "coach" && (
          <div className="pt-2">
            <StatTiles types={data.types} values={data.team} dark />
          </div>
        )}
      </MatchHeader>
      {data.kind === "player" ? (
        <>
          <h2 className={eyebrow}>Mes stats</h2>
          <CardSection aria-label="Mes stats du match">
            {data.mine.played ? (
              <>
                <StatTiles types={data.types} values={data.mine.values} />
                <p className="text-xs text-muted-foreground">Saisi par ton coach, au bord du terrain ou depuis la feuille de match.</p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">Pas de stats sur ce match.</p>
            )}
          </CardSection>
          <h2 className={eyebrow}>L&apos;équipe</h2>
          <CardSection aria-label="Moi et l'équipe">
            {data.types.map((type) => {
                const mine = data.mine.played ? data.mine.values[type.id] : undefined;
                const team = data.team[type.id];
                return (
                  <div key={type.id} className="flex flex-col gap-1.5">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-sm font-semibold">{type.name}</span>
                      <span className="text-xs text-muted-foreground">
                        Toi {shortStat(mine)} · équipe {shortStat(team)}
                      </span>
                    </div>
                    {/* Barre : l'équipe ; repère noir : toi. */}
                    <div aria-hidden className="relative h-2.5 rounded-full bg-muted">
                      <span className="block h-full rounded-full bg-primary" style={{ width: `${(team.rate ?? 0) * 100}%` }} />
                      {mine && mine.rate !== null && (
                        <span className="absolute -top-0.5 h-3.5 w-1 -translate-x-1/2 rounded-full bg-foreground" style={{ left: `${mine.rate * 100}%` }} />
                      )}
                    </div>
                  </div>
                );
              })}
            <p aria-hidden className="flex gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-primary" />
                Équipe
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-3.5 w-1 rounded-full bg-foreground" />
                Toi
              </span>
            </p>
          </CardSection>
        </>
      ) : (
        <>
          <Link href={`/saisie/${session.id}`} className="flex min-h-16 items-center justify-between gap-3 rounded-2xl border-[1.5px] border-primary/30 bg-card p-4">
            <span className="flex flex-col">
              <span className="font-bold">{progress && progress.entered > 0 ? "Compléter les stats" : "Saisir les stats"}</span>
              {progress && (
                <span className="text-[13px] text-muted-foreground">
                  {progress.entered} joueurs saisis sur {progress.total}
                  {progress.video && " · vidéo jointe"}
                </span>
              )}
            </span>
            <ChevronRight aria-hidden className="size-5 shrink-0" />
          </Link>
          <Link href={`/video/${session.id}`} className="flex min-h-14 items-center justify-between gap-3 rounded-2xl bg-card px-4 font-semibold">
            Vidéo du match
            <ChevronRight aria-hidden className="size-5 shrink-0" />
          </Link>
          <Link href={`/saisie/${session.id}/avis`} className="flex min-h-16 items-center justify-between gap-3 rounded-2xl bg-[#f1ffd0] p-4">
            <span className="flex flex-col">
              <span className="font-bold">Mon ressenti d&apos;après-match</span>
              <span className="text-[13px] text-muted-foreground">Privé, rien que pour toi</span>
            </span>
            <ChevronRight aria-hidden className="size-5 shrink-0" />
          </Link>
          <ScoreForm sessionId={session.id} scoreHome={session.scoreHome ?? null} scoreAway={session.scoreAway ?? null} />
          <h2 className={eyebrow}>Classement du match</h2>
          {data.types.map((type) => (
            <details key={type.id} className="rounded-2xl bg-card px-4">
              <summary className="flex min-h-14 cursor-pointer items-center font-semibold">{type.name}</summary>
              <div className="pb-3">
                <RankingList rows={data.rankings[type.id] ?? []} />
              </div>
            </details>
          ))}
        </>
      )}
    </AppShell>
  );
}
