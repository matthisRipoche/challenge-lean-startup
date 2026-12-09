import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { AttendanceButtons } from "@/components/attendance-buttons";
import { countsLabel, SessionIcon, sessionMeta, StatusChip } from "@/components/attendance-ui";
import { CardSection } from "@/components/ui/card-section";
import { canAnswerAttendance, weekBounds } from "@/lib/attendance";
import { getAttendanceSummaries, getWeekSessions } from "@/lib/attendance-data";
import { sessionTitle } from "@/lib/feeling";
import { dayLabel, weekRangeLabel } from "@/lib/format";
import { requireAccess } from "@/lib/session";
import { getMyTeam } from "@/lib/team";

export default function CalendrierPage({ searchParams }: PageProps<"/calendrier">) {
  return (
    <Suspense>
      <Calendrier searchParams={searchParams} />
    </Suspense>
  );
}

// ?semaine=-1, 0, 1… : décalage en semaines (jamais une donnée de ressenti dans l'URL).
function parseOffset(value: string | string[] | undefined): number {
  const n = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(n) ? Math.max(-12, Math.min(12, n)) : 0;
}

async function Calendrier({ searchParams }: { searchParams: PageProps<"/calendrier">["searchParams"] }) {
  await connection();
  const user = await requireAccess();
  const offset = parseOffset((await searchParams).semaine);
  const team = await getMyTeam(user.id);
  const now = new Date();
  const isPlayer = user.role === "PLAYER";

  const { start, end } = weekBounds(now, offset);
  const sessions = team ? await getWeekSessions(team.id, now, offset) : [];
  const summaries = team ? await getAttendanceSummaries(team.id, sessions.map((s) => s.id)) : new Map();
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
      href={target === 0 ? "/calendrier" : `/calendrier?semaine=${target}`}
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

      {!team && (
        <CardSection>
          <span className="text-sm text-muted-foreground">Pas encore d&apos;équipe : le calendrier arrive avec elle.</span>
        </CardSection>
      )}
      {team && days.length === 0 && (
        <CardSection>
          <span className="text-sm text-muted-foreground">Rien de prévu cette semaine-là. Profites-en pour récupérer.</span>
        </CardSection>
      )}

      {days.map((day) => (
        <section key={day.label} className="flex flex-col gap-2">
          <h2 className="text-[15px] leading-[21px] font-semibold first-letter:uppercase">{day.label}</h2>
          {day.sessions.map((session) => {
            const summary = summaries.get(session.id);
            const mine = isPlayer ? summary?.rows.find((r: { playerId: string }) => r.playerId === user.id)?.status : undefined;
            const open = canAnswerAttendance(session.date, now);
            return (
              <article key={session.id} className="flex flex-col gap-3 rounded-[18px] bg-card p-3.5">
                <Link href={`/calendrier/${session.id}`} className="flex min-h-11 items-center gap-3">
                  <SessionIcon type={session.type} />
                  <span className="flex min-w-0 grow flex-col gap-0.5">
                    <span className="text-[15px] leading-[21px] font-semibold">{sessionTitle(session)}</span>
                    <span className="text-xs leading-[17px] text-muted-foreground">{sessionMeta(session)}</span>
                  </span>
                  {isPlayer && <StatusChip status={mine && mine !== "NO_ANSWER" ? mine : open ? "TO_ANSWER" : "NO_ANSWER"} />}
                  <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                </Link>
                {summary && <p className="text-xs leading-4 text-muted-foreground">{countsLabel(summary)}</p>}
                {isPlayer && open && <AttendanceButtons sessionId={session.id} current={mine && mine !== "NO_ANSWER" ? mine : null} />}
              </article>
            );
          })}
        </section>
      ))}
    </AppShell>
  );
}
