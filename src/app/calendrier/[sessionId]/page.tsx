import { Avatar } from "@/components/avatar";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { AttendanceButtons } from "@/components/attendance-buttons";
import { countsLabel, SessionIcon, sessionMeta, StatusChip } from "@/components/attendance-ui";
import { DailyFeelingCard } from "@/components/daily-feeling-card";
import { MatchHeader } from "@/components/match-header";
import { canAnswerAttendance } from "@/lib/attendance";
import { getAttendanceSummaries, getNextSession } from "@/lib/attendance-data";
import { getCallupContext, getMyCallup } from "@/lib/callups-data";
import { sessionTitle } from "@/lib/feeling";
import { dayLabel, isSameDay } from "@/lib/format";
import { requireAccess } from "@/lib/session";
import { findMySession, listMyTeams } from "@/lib/team";

import { PlayerCallup } from "./player-callup";

export default function SeancePage({ params }: PageProps<"/calendrier/[sessionId]">) {
  return (
    <Suspense>
      <Seance params={params} />
    </Suspense>
  );
}

async function Seance({ params }: { params: PageProps<"/calendrier/[sessionId]">["params"] }) {
  await connection();
  const { sessionId } = await params;
  const user = await requireAccess();
  // Séance d'une de mes équipes seulement : sinon 404, jamais les données d'une autre équipe.
  const [found, teams] = await Promise.all([findMySession(user.id, sessionId), listMyTeams(user.id)]);
  if (!found) notFound();
  const { session, team } = found;
  // Le coach qui ouvre un match arrive directement sur les joueurs à convoquer.
  if (user.role === "COACH" && session.type === "MATCH") redirect(`/convocations/${session.id}`);
  const summary = (await getAttendanceSummaries(team.id, [session.id])).get(session.id);
  if (!summary) notFound();

  const now = new Date();
  const open = canAnswerAttendance(session.date, now);
  const mine = user.role === "PLAYER" ? summary.rows.find((r) => r.playerId === user.id)?.status : undefined;
  // Convocation : le joueur ne reçoit que la sienne (RG-23). Match à venir seulement pour le coach.
  const isMatch = session.type === "MATCH";
  const myCallup = user.role === "PLAYER" && isMatch ? await getMyCallup(user.id, session.id) : null;

  // Convocation publiée : le joueur voit la page de convocation de la maquette, pas la liste des réponses.
  const context = myCallup ? await getCallupContext(user.id, session.id) : null;
  if (myCallup && context) {
    return (
      <AppShell back={{ href: "/accueil", label: "Convocation" }}>
        <PlayerCallup session={session} callup={myCallup} context={context} next={await getNextSession(team.id, session.date > now ? session.date : now)}>
          {myCallup.selected && open && (
            <section aria-label="Ta réponse" className="flex flex-col gap-2.5 rounded-[20px] bg-card p-4">
              <span className="text-[15px] leading-[21px] font-semibold">Tu viens ?</span>
              <AttendanceButtons sessionId={session.id} current={mine && mine !== "NO_ANSWER" ? mine : null} />
            </section>
          )}
        </PlayerCallup>
      </AppShell>
    );
  }

  return (
    <AppShell back={{ href: "/calendrier", label: "Agenda" }}>
      {isMatch && user.role === "PLAYER" ? (
        <MatchHeader session={session} label={teams.length > 1 ? team.name : "Match"} />
      ) : (
        <div className="flex items-center gap-3">
          <SessionIcon type={session.type} />
          <div className="flex flex-col gap-0.5">
            {teams.length > 1 && <span className="text-xs font-semibold">{team.name}</span>}
            <h1>{sessionTitle(session)}</h1>
            <p className="text-sm leading-5 text-muted-foreground first-letter:uppercase">
              {dayLabel(session.date)} · {sessionMeta(session)}
            </p>
          </div>
        </div>
      )}

      {user.role === "PLAYER" && isMatch && !myCallup && open && (
        <p className="rounded-[18px] bg-card px-4 py-3 text-sm text-muted-foreground">Pas encore de convocation.</p>
      )}
      {user.role === "PLAYER" && open && (
        <section aria-label="Ta réponse" className="flex flex-col gap-2.5 rounded-[20px] bg-card p-4">
          <span className="text-[15px] leading-[21px] font-semibold">Tu viens ?</span>
          <AttendanceButtons sessionId={session.id} current={mine && mine !== "NO_ANSWER" ? mine : null} />
        </section>
      )}
      {user.role === "PLAYER" && !open && (
        <p className="text-sm text-muted-foreground">Cette séance a commencé : les réponses sont fermées.</p>
      )}

      {user.role === "PLAYER" && isSameDay(session.date, now) && <DailyFeelingCard userId={user.id} />}

      <section aria-labelledby="reponses" className="flex flex-col gap-2">
        <div className="flex flex-col gap-0.5">
          <h2 id="reponses" className="text-[13px] leading-[18px] font-semibold tracking-[0.04em] text-muted-foreground uppercase">
            Réponses de l&apos;équipe
          </h2>
          <p className="text-xs leading-4 text-muted-foreground">{countsLabel(summary)}</p>
        </div>
        <ul className="flex flex-col rounded-[18px] bg-card px-3.5 py-1">
          {summary.rows.map((row) => (
            <li key={row.playerId} className="flex min-h-[52px] items-center gap-3 border-b border-border last:border-b-0">
              <Avatar userId={row.playerId} name={row.firstName} className="size-[30px] bg-background text-xs" />
              <span className="grow text-[15px] leading-[21px] font-medium">{row.firstName}</span>
              <StatusChip status={row.status} />
            </li>
          ))}
        </ul>
      </section>
    </AppShell>
  );
}
