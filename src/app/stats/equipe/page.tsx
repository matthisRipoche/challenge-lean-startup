import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { EmptyStats, RankingList, StatTiles } from "@/components/stats-ui";
import { sessionTitle } from "@/lib/feeling";
import { dayLabel } from "@/lib/format";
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
      <h1>
        Les <span className="accent">stats</span>
      </h1>
      {!data || data.matches.length === 0 ? (
        <EmptyStats />
      ) : (
        <>
          {[...data.matches].reverse().map((m) => (
            <Link key={m.session.id} href={`/stats/match/${m.session.id}`} className="flex flex-col gap-2.5 rounded-2xl bg-card p-4">
              <span className="flex items-center justify-between gap-3">
                <span className="text-xs text-muted-foreground first-letter:uppercase">{dayLabel(m.session.date)}</span>
                {data.isCoach && (
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${m.done ? "bg-[#f2ffd0] text-[#3d5200]" : "bg-[#ffe3ec] text-[#a3123f]"}`}>
                    {m.done ? "Complet" : "À compléter"}
                  </span>
                )}
              </span>
              <span className="text-base font-bold">{sessionTitle(m.session)}</span>
              <StatTiles types={data.types.filter((t) => t.mode === "SUCCESS")} values={m.values} />
            </Link>
          ))}
          {data.rankings && (
            <>
              <h2 className="text-xs leading-4 font-semibold tracking-[0.05em] text-muted-foreground uppercase">Classement des joueurs</h2>
              {data.types.map((type) => (
                <details key={type.id} className="rounded-2xl bg-card px-4">
                  <summary className="flex min-h-14 cursor-pointer items-center font-semibold">{type.name}</summary>
                  <div className="pb-3">
                    <RankingList rows={data.rankings![type.id] ?? []} />
                  </div>
                </details>
              ))}
            </>
          )}
        </>
      )}
    </AppShell>
  );
}
