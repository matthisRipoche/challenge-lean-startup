import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { MatchHeader } from "@/components/match-header";
import { RankingList, shortStat, StatCard, StatTiles } from "@/components/stats-ui";
import { CardSection } from "@/components/ui/card-section";
import { requireAccess } from "@/lib/session";
import { getMatchStats } from "@/lib/stats-data";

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
              <StatTiles types={data.types} values={data.mine.values} />
            ) : (
              <p className="text-sm text-muted-foreground">Pas de stats sur ce match.</p>
            )}
          </CardSection>
          <h2 className={eyebrow}>L&apos;équipe</h2>
          <CardSection aria-label="Moi et l'équipe">
            {data.types
              .filter((type) => type.mode === "SUCCESS")
              .map((type) => {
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
                      <span className="block h-full rounded-full bg-primary" style={{ width: `${"rate" in team ? (team.rate ?? 0) * 100 : 0}%` }} />
                      {mine && "rate" in mine && mine.rate !== null && (
                        <span className="absolute -top-0.5 h-3.5 w-1 -translate-x-1/2 rounded-full bg-foreground" style={{ left: `${mine.rate * 100}%` }} />
                      )}
                    </div>
                  </div>
                );
              })}
          </CardSection>
        </>
      ) : (
        <>
          <Link href={`/saisie/${session.id}`} className="flex min-h-14 items-center justify-between gap-3 rounded-2xl border-[1.5px] border-primary/30 bg-card px-4">
            <span className="font-semibold">Saisir ou compléter les stats</span>
            <ChevronRight aria-hidden className="size-5 shrink-0" />
          </Link>
          {data.types.map((type) => (
            <StatCard key={type.id} title={type.name}>
              <RankingList rows={data.rankings[type.id] ?? []} />
            </StatCard>
          ))}
        </>
      )}
    </AppShell>
  );
}
