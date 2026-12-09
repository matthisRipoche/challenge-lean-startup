import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { AttendanceButtons } from "@/components/attendance-buttons";
import { countsLabel, SessionIcon, sessionMeta, StatusChip } from "@/components/attendance-ui";
import { teamPillClass } from "@/components/team-switcher";
import { buttonVariants } from "@/components/ui/button";
import { CardSection } from "@/components/ui/card-section";
import { calendarHref, canAnswerAttendance, parseTeamFilter, weekBounds } from "@/lib/attendance";
import { getCalendarSessions } from "@/lib/attendance-data";
import { sessionTitle } from "@/lib/feeling";
import { dayLabel, weekRangeLabel } from "@/lib/format";
import { requireAccess } from "@/lib/session";
import { listMyTeams } from "@/lib/team";

export default function CalendrierPage({ searchParams }: PageProps<"/calendrier">) {
  return (
    <Suspense>
      <Calendrier searchParams={searchParams} />
    </Suspense>
  );
}

// ?semaine=-1, 0, 1… : décalage en semaines. ?equipe=<id> : filtre. Jamais une donnée de ressenti dans l'URL.
function parseOffset(value: string | string[] | undefined): number {
  const n = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(n) ? Math.max(-12, Math.min(12, n)) : 0;
}

async function Calendrier({ searchParams }: { searchParams: PageProps<"/calendrier">["searchParams"] }) {
  await connection();
  const user = await requireAccess();
  const { semaine, equipe } = await searchParams;
  const offset = parseOffset(semaine);
  const teams = await listMyTeams(user.id);
  const filter = parseTeamFilter(
    equipe,
    teams.map((t) => t.id),
  );
  const severalTeams = teams.length > 1;
  const now = new Date();
  const isPlayer = user.role === "PLAYER";

  const { start, end } = weekBounds(now, offset);
  const sessions = await getCalendarSessions(filter ? teams.filter((t) => t.id === filter) : teams, now, offset);
  const range = weekRangeLabel(start, new Date(end.getTime() - 1));

  // Séances regroupées par jour.
  const days: { label: string; sessions: typeof sessions }[] = [];
  for (const session of sessions) {
    const label = dayLabel(session.date);
    const last = days[days.length - 1];
    if (last?.label === label) last.sessions.push(session);
    else days.push({ label, sessions: [session] });
  }

  const nav = (target: number, label: string, Icon: typeof ChevronLeft) => (
    <Link
      href={calendarHref(target, filter)}
      aria-label={label}
      className="flex size-11 items-center justify-center rounded-full bg-background"
    >
      <Icon aria-hidden className="size-[18px]" />
    </Link>
  );

  return (
    <AppShell>
      <h1>Calendrier</h1>

      <div className="flex items-center justify-between rounded-[20px] bg-card p-3">
        {nav(offset - 1, "Semaine précédente", ChevronLeft)}
        <span className="flex flex-col items-center text-center">
          <span className="text-base leading-[22px] font-semibold">{offset === 0 ? "Cette semaine" : `Semaine du ${range.split(" au ")[0]}`}</span>
          <span className="text-xs leading-4 text-muted-foreground">{range}</span>
        </span>
        {nav(offset + 1, "Semaine suivante", ChevronRight)}
      </div>

      {severalTeams && (
        <nav aria-label="Filtrer par équipe" className="flex flex-wrap gap-2">
          {[{ id: null, name: "Toutes" }, ...teams].map(({ id, name }) => (
            <Link key={id ?? "toutes"} href={calendarHref(offset, id)} aria-current={id === filter ? "true" : undefined} className={teamPillClass(id === filter)}>
              {name}
            </Link>
          ))}
        </nav>
      )}

      {!isPlayer && teams.length > 0 && (
        <Link href="/calendrier/nouveau" className={buttonVariants({ size: "lg" })}>
          <Plus aria-hidden />
          Ajouter une séance
        </Link>
      )}

      {teams.length === 0 && (
        <CardSection>
          <span className="text-sm text-muted-foreground">Pas encore d&apos;équipe : le calendrier arrive avec elle.</span>
        </CardSection>
      )}
      {teams.length > 0 && days.length === 0 && (
        <CardSection>
          <span className="text-sm text-muted-foreground">Rien de prévu cette semaine-là. Profites-en pour récupérer.</span>
        </CardSection>
      )}

      {days.map((day) => (
        <section key={day.label} className="flex flex-col gap-2">
          <h2 className="text-[15px] leading-[21px] font-semibold first-letter:uppercase">{day.label}</h2>
          {day.sessions.map((session) => {
            const { summary } = session;
            const mine = isPlayer ? summary.rows.find((r) => r.playerId === user.id)?.status : undefined;
            const open = canAnswerAttendance(session.date, now);
            return (
              <article key={session.id} className="flex flex-col gap-3 rounded-[18px] bg-card p-3.5">
                <Link href={`/calendrier/${session.id}`} className="flex min-h-11 items-center gap-3">
                  <SessionIcon type={session.type} />
                  <span className="flex min-w-0 grow flex-col gap-0.5">
                    <span className="text-[15px] leading-[21px] font-semibold">{sessionTitle(session)}</span>
                    {severalTeams && <span className="text-xs font-semibold">{session.teamName}</span>}
                    <span className="text-xs leading-[17px] text-muted-foreground">{sessionMeta(session)}</span>
                  </span>
                  {isPlayer && <StatusChip status={mine && mine !== "NO_ANSWER" ? mine : open ? "TO_ANSWER" : "NO_ANSWER"} />}
                  <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                </Link>
                <p className="text-xs leading-4 text-muted-foreground">{countsLabel(summary)}</p>
                {isPlayer && open && <AttendanceButtons sessionId={session.id} current={mine && mine !== "NO_ANSWER" ? mine : null} />}
              </article>
            );
          })}
        </section>
      ))}
    </AppShell>
  );
}
