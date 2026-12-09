import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { EmptyStats, MatchStatRow, RankingList, StatCard } from "@/components/stats-ui";
import { TeamSwitcher } from "@/components/team-switcher";
import { requireAccess } from "@/lib/session";
import { getTeamStats } from "@/lib/stats-data";

export default function TeamStatsPage() {
  return (
    <Suspense>
      <TeamStats />
    </Suspense>
  );
}

// EF-34 : totaux et % de l'équipe par match. Le classement nominatif est réservé au coach.
async function TeamStats() {
  await connection();
  const user = await requireAccess();
  const data = await getTeamStats(user.id, user.role === "COACH");

  return (
    <AppShell back={user.role === "COACH" ? undefined : { href: "/stats", label: "Mes stats" }}>
      <h1>Stats de l&apos;équipe</h1>
      <TeamSwitcher userId={user.id} />
      {!data || data.matches.length === 0 ? (
        <EmptyStats />
      ) : (
        data.types.map((type) => (
          <StatCard key={type.id} title={type.name}>
            <ul className="flex flex-col divide-y divide-border">
              {data.matches.map((m) => (
                <MatchStatRow key={m.session.id} session={m.session} value={m.values[type.id]} />
              ))}
            </ul>
            {data.rankings && (
              <div className="flex flex-col gap-1 border-t border-border pt-3">
                <h3 className="text-xs leading-4 font-semibold tracking-[0.04em] text-muted-foreground uppercase">Classement des joueurs</h3>
                <RankingList rows={data.rankings[type.id] ?? []} />
              </div>
            )}
          </StatCard>
        ))
      )}
    </AppShell>
  );
}
