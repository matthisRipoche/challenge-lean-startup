import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { EmptyStats, RankingList, StatTiles } from "@/components/stats-ui";
import { sessionTitle } from "@/lib/feeling";
import { dayLabel } from "@/lib/format";
import { requireAccess } from "@/lib/session";
import { getEntryProgress, type EntryProgress } from "@/lib/stat-entry-data";
import { scoreLabel } from "@/lib/score";
import { getTeamStats } from "@/lib/stats-data";
import { getMyTeam } from "@/lib/team";

function progressLine(progress: EntryProgress | undefined, done: boolean): string {
  if (!progress) return "";
  const entry = done ? "Stats complètes" : `${progress.entered} joueurs saisis sur ${progress.total}`;
  return progress.video ? `${entry} · vidéo jointe` : entry;
}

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
  const team = data?.isCoach ? await getMyTeam(user.id) : null;
  const progress = team && data ? await getEntryProgress(team.id, data.matches.map((m) => m.session.id)) : null;

  return (
    <AppShell back={user.role === "COACH" ? undefined : { href: "/stats", label: "Mes stats" }}>
      <h1>
        Les <span className="accent">stats</span>
      </h1>
      {data?.isCoach && data.matches.length > 0 && <p className="text-sm text-muted-foreground">Choisis le match à compléter ou à revoir.</p>}
      {!data || data.matches.length === 0 ? (
        <EmptyStats />
      ) : (
        <>
          {[...data.matches].reverse().map((m) => {
            // Côté coach, un match ne s'ouvre qu'une fois la convocation envoyée.
            const locked = data.isCoach && !m.sent;
            const badge = locked
              ? { text: "À convoquer", style: "bg-muted text-muted-foreground" }
              : m.done
                ? { text: "Complet", style: "bg-[#f2ffd0] text-[#3d5200]" }
                : { text: "À compléter", style: "bg-[#ffe3ec] text-[#a3123f]" };
            const body = (
              <>
                <span className="flex items-center justify-between gap-3">
                  <span className="text-xs text-muted-foreground first-letter:uppercase">{dayLabel(m.session.date)}</span>
                  {data.isCoach && <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${badge.style}`}>{badge.text}</span>}
                </span>
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-base font-bold">{sessionTitle(m.session)}</span>
                  <span className="shrink-0 text-base font-extrabold">{scoreLabel(m.session)}</span>
                </span>
                {progress ? (
                  <span className="text-[13px] text-muted-foreground">
                    {locked ? "Envoie la convocation pour saisir les stats" : progressLine(progress.get(m.session.id), m.done)}
                  </span>
                ) : (
                  <StatTiles types={data.types} values={m.values} />
                )}
              </>
            );
            return locked ? (
              <div key={m.session.id} className="flex flex-col gap-2.5 rounded-2xl bg-card/60 p-4">
                {body}
              </div>
            ) : (
              <Link key={m.session.id} href={`/stats/match/${m.session.id}`} className="flex flex-col gap-2.5 rounded-2xl bg-card p-4 outline-none focus-visible:ring-3 focus-visible:ring-ring">
                {body}
              </Link>
            );
          })}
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
