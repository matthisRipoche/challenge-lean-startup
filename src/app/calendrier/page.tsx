import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { AttendanceButtons } from "@/components/attendance-buttons";
import { countsLabel, SessionIcon, sessionMeta, StatusChip } from "@/components/attendance-ui";
import { CardSection } from "@/components/ui/card-section";
import { MonthCalendar } from "@/components/month-calendar";
import { calendarHref, canAnswerAttendance, parseTeamFilter } from "@/lib/attendance";
import { getCalendarSessions } from "@/lib/attendance-data";
import { dayKey, monthView, parseDay, weekView } from "@/lib/calendar";
import { sessionTitle } from "@/lib/feeling";
import { dayLabel } from "@/lib/format";
import { requireAccess } from "@/lib/session";
import { listMyTeams } from "@/lib/team";
import { cn } from "@/lib/utils";

import { CoachWeek } from "./coach-week";

// Pastille du filtre par équipe.
function teamPillClass(active: boolean): string {
  return cn(
    "flex min-h-11 items-center rounded-full px-4 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring",
    active ? "bg-primary text-primary-foreground" : "border border-border bg-card",
  );
}

export default function CalendrierPage({ searchParams }: PageProps<"/calendrier">) {
  return (
    <Suspense>
      <Calendrier searchParams={searchParams} />
    </Suspense>
  );
}

// ?jour=AAAA-MM-JJ : jour choisi (et donc mois affiché). ?equipe=<id> : filtre. Jamais une donnée de ressenti dans l'URL.
async function Calendrier({ searchParams }: { searchParams: PageProps<"/calendrier">["searchParams"] }) {
  await connection();
  const user = await requireAccess();
  const { jour, equipe } = await searchParams;
  const teams = await listMyTeams(user.id);
  const filter = parseTeamFilter(
    equipe,
    teams.map((t) => t.id),
  );
  const severalTeams = teams.length > 1;
  const now = new Date();
  const isPlayer = user.role === "PLAYER";

  const today = dayKey(now);
  const selected = parseDay(jour, today);
  const view = monthView(selected, today);
  // Le coach lit sa semaine, le joueur son mois.
  const week = isPlayer ? null : weekView(selected);
  const sessions = await getCalendarSessions(filter ? teams.filter((t) => t.id === filter) : teams, (week ?? view).range);

  const types = new Map<string, Set<"MATCH" | "TRAINING">>();
  for (const session of sessions) {
    const day = dayKey(session.date);
    types.set(day, (types.get(day) ?? new Set()).add(session.type));
  }
  const daySessions = sessions.filter((s) => dayKey(s.date) === selected);
  const dayTitle = dayLabel(new Date(`${selected}T12:00:00Z`));

  return (
    <AppShell>
      <h1>
        {isPlayer ? "Mon" : "Ton"} <span className="accent">agenda</span>
      </h1>

      {severalTeams && (
        <nav aria-label="Filtrer par équipe" className="flex flex-wrap gap-2">
          {[{ id: null, name: "Toutes" }, ...teams].map(({ id, name }) => (
            <Link key={id ?? "toutes"} href={calendarHref(jour ? selected : null, id)} aria-current={id === filter ? "true" : undefined} className={teamPillClass(id === filter)}>
              {name}
            </Link>
          ))}
        </nav>
      )}

      {week && teams.length > 0 && <CoachWeek week={week} sessions={sessions} teamId={filter} showTeam={severalTeams} now={now} />}

      {isPlayer && teams.length > 0 && <MonthCalendar view={view} types={types} selected={selected} today={today} teamId={filter} />}

      {teams.length === 0 && (
        <CardSection>
          <span className="text-sm text-muted-foreground">Pas encore d&apos;équipe : le calendrier arrive avec elle.</span>
        </CardSection>
      )}
      {isPlayer && teams.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-[15px] leading-[21px] font-semibold first-letter:uppercase">{selected === today ? `Aujourd’hui · ${dayTitle}` : dayTitle}</h2>
          {daySessions.length === 0 && (
            <CardSection>
              <span className="text-sm text-muted-foreground">Rien de prévu ce jour-là. Profites-en pour récupérer.</span>
            </CardSection>
          )}
          {daySessions.map((session) => {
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
      )}
    </AppShell>
  );
}
