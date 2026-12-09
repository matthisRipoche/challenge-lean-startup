// Agenda du coach (maquette) : la semaine en cartes, une par séance, sans grille de mois.
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import Link from "next/link";

import { countsLabel, StatusChip } from "@/components/attendance-ui";
import { Avatar } from "@/components/avatar";
import { buttonVariants } from "@/components/ui/button";
import { CardSection } from "@/components/ui/card-section";
import { calendarHref } from "@/lib/attendance";
import { getPublishedCallupIds, type CalendarSession } from "@/lib/attendance-data";
import { dayKey, type weekView } from "@/lib/calendar";
import { sessionTitle } from "@/lib/feeling";
import { dayLabel, hourLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

const arrow = "flex size-11 shrink-0 items-center justify-center rounded-full bg-card outline-none focus-visible:ring-3 focus-visible:ring-ring";

function statusOf(session: CalendarSession, published: boolean, today: string, now: Date) {
  if (session.date <= now) return { text: "Terminé", style: "bg-muted text-muted-foreground" };
  if (session.type === "MATCH") {
    return published
      ? { text: "Convocation envoyée", style: "bg-[#F2FFD0] text-[#3D5200]" }
      : { text: "À convoquer", style: "bg-[#FFE3EC] text-[#A3123F]" };
  }
  return dayKey(session.date) === today ? { text: "Aujourd’hui", style: "bg-[#F2ECFF] text-[#5A1FD1]" } : { text: "À venir", style: "bg-muted text-muted-foreground" };
}

export async function CoachWeek({
  week,
  sessions,
  teamId,
  showTeam,
  now,
}: {
  week: ReturnType<typeof weekView>;
  sessions: CalendarSession[];
  teamId: string | null;
  showTeam: boolean;
  now: Date;
}) {
  const published = await getPublishedCallupIds(sessions.filter((s) => s.type === "MATCH").map((s) => s.id));
  const today = dayKey(now);

  return (
    <>
      <div className="flex items-center gap-2">
        <Link href={calendarHref(week.previous, teamId)} aria-label="Semaine précédente" className={arrow}>
          <ChevronLeft aria-hidden className="size-5" />
        </Link>
        <p className="grow text-center text-sm font-semibold">{week.label}</p>
        <Link href={calendarHref(week.next, teamId)} aria-label="Semaine suivante" className={arrow}>
          <ChevronRight aria-hidden className="size-5" />
        </Link>
      </div>

      {sessions.length === 0 && (
        <CardSection>
          <span className="text-sm text-muted-foreground">Rien de prévu cette semaine.</span>
        </CardSection>
      )}

      {sessions.map((session) => {
        const status = statusOf(session, published.has(session.id), today, now);
        const isMatch = session.type === "MATCH";
        const body = (
          <>
            <span className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-background px-2.5 py-1 text-[11px] leading-[14px] font-semibold text-muted-foreground first-letter:uppercase">
                {dayLabel(session.date)} · {hourLabel(session.date)}
              </span>
              <span className={cn("rounded-full px-2.5 py-1 text-[11px] leading-[14px] font-semibold whitespace-nowrap", status.style)}>{status.text}</span>
            </span>
            <span className="text-[17px] leading-6 font-bold">{sessionTitle(session)}</span>
            <span className="flex flex-wrap justify-between gap-x-3 text-xs leading-[17px] text-muted-foreground">
              <span>{[showTeam ? session.teamName : null, isMatch ? (session.home ? "Domicile" : "Extérieur") : null].filter(Boolean).join(" · ")}</span>
              <span>{countsLabel(session.summary)}</span>
            </span>
          </>
        );

        if (isMatch) {
          return (
            <Link
              key={session.id}
              href={`/calendrier/${session.id}`}
              className="flex flex-col gap-2.5 rounded-[24px] border-l-6 border-primary bg-[#EEE6FF] p-4 outline-none focus-visible:ring-3 focus-visible:ring-ring"
            >
              {body}
              <span className="text-sm font-semibold text-primary">
                {session.date > now && !published.has(session.id) ? "Ouvrir le match et convoquer →" : "Ouvrir le match →"}
              </span>
            </Link>
          );
        }
        return (
          <article key={session.id} className="flex flex-col gap-2.5 rounded-[24px] bg-card p-4">
            {body}
            <details>
              <summary className="flex min-h-11 w-fit cursor-pointer list-none items-center rounded-full border-[1.5px] border-input px-4 text-[13px] font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring">
                Voir les réponses
              </summary>
              <ul className="mt-2.5 flex flex-col gap-1.5">
                {session.summary.rows.map((row) => (
                  <li key={row.playerId} className="flex items-center gap-2.5 rounded-xl bg-background px-2.5 py-2">
                    <Avatar userId={row.playerId} name={row.firstName} className="size-[26px] bg-secondary text-[11px] text-secondary-foreground" />
                    <span className="grow text-sm font-semibold">{row.firstName}</span>
                    <StatusChip status={row.status} />
                  </li>
                ))}
              </ul>
              <Link href={`/calendrier/${session.id}`} className="mt-1 flex min-h-11 items-center text-sm font-semibold text-primary">
                Ouvrir la séance →
              </Link>
            </details>
          </article>
        );
      })}

      <Link href="/calendrier/nouveau" className={buttonVariants({ size: "lg" })}>
        <Plus aria-hidden />
        Ajouter une séance
      </Link>
    </>
  );
}
