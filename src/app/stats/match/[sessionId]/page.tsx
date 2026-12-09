import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { sessionMeta } from "@/components/attendance-ui";
import { RankingList, StatCard } from "@/components/stats-ui";
import { CardSection } from "@/components/ui/card-section";
import { sessionTitle } from "@/lib/feeling";
import { dayLabel } from "@/lib/format";
import { requireAccess } from "@/lib/session";
import { formatStat } from "@/lib/stats-compute";
import { getMatchStats } from "@/lib/stats-data";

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
      <header className="flex flex-col gap-1 rounded-[20px] bg-foreground p-4 text-background">
        <span className="text-xs leading-4 font-semibold tracking-[0.04em] text-secondary uppercase">Stats · {dayLabel(session.date)}</span>
        <h1 className="text-2xl leading-8">{sessionTitle(session)}</h1>
        <span className="text-[13px] leading-[18px] opacity-80">{sessionMeta(session)}</span>
      </header>
      {data.kind === "player" ? (
        data.mine.played ? (
          <CardSection aria-label="Mes stats du match">
            <dl className="flex flex-col divide-y divide-border">
              {data.types.map((type) => (
                <div key={type.id} className="flex min-h-11 items-center justify-between gap-3">
                  <dt className="text-sm">{type.name}</dt>
                  <dd className="text-[15px] font-semibold">{formatStat(data.mine.values[type.id])}</dd>
                </div>
              ))}
            </dl>
          </CardSection>
        ) : (
          <CardSection>
            <p className="text-sm text-muted-foreground">Pas de stats sur ce match.</p>
          </CardSection>
        )
      ) : (
        data.types.map((type) => (
          <StatCard key={type.id} title={type.name}>
            <p className="text-[15px] font-semibold">Équipe : {formatStat(data.team[type.id])}</p>
            <RankingList rows={data.rankings[type.id] ?? []} />
          </StatCard>
        ))
      )}
    </AppShell>
  );
}
