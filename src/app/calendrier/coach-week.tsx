// Agenda du coach (maquette) : la semaine en cartes, une par séance, sans grille de mois.
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import Link from "next/link";

import { Avatar } from "@/components/avatar";
import { buttonVariants } from "@/components/ui/button";
import { CardSection } from "@/components/ui/card-section";
import { calendarHref, type AttendanceRowStatus } from "@/lib/attendance";
import { getPublishedCallups, type CalendarSession } from "@/lib/attendance-data";
import { dayKey, type weekView } from "@/lib/calendar";
import { hourLabel, pluralize } from "@/lib/format";
import { cn } from "@/lib/utils";

const arrow = "flex size-11 shrink-0 items-center justify-center rounded-full bg-card outline-none focus-visible:ring-3 focus-visible:ring-ring";
const card = "flex flex-col gap-2 rounded-[28px] bg-card p-4";
const pill = "rounded-full px-2.5 py-1 text-[11px] leading-[14px] font-semibold whitespace-nowrap";
const PILLS = { vio: "bg-[#f2ecff] text-[#5a1fd1]", warn: "bg-[#ffe3ec] text-[#a3123f]", ok: "bg-[#f2ffd0] text-[#3d5200]", priv: "bg-[#f0eef4] text-[#5e5e66]" };
const ANSWERS: Record<AttendanceRowStatus, { text: string; style: string }> = {
  PRESENT: { text: "Présent·e", style: "bg-[#e4ffa0]" },
  ABSENT: { text: "Absent·e", style: "bg-[#ffd1e0]" },
  NO_ANSWER: { text: "Sans réponse", style: "bg-[#eceaf2]" },
};
const ORDER: AttendanceRowStatus[] = ["PRESENT", "ABSENT", "NO_ANSWER"];
const shortDay = new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", timeZone: "Europe/Paris" });

// « Sam. 12 · 14h »
function dayTag(date: Date): string {
  const day = shortDay.format(date);
  return `${day[0].toUpperCase()}${day.slice(1)} · ${hourLabel(date)}`;
}

function statusOf(session: CalendarSession, published: boolean, today: string, now: Date) {
  if (session.date <= now) return { text: "Terminé", style: PILLS.priv };
  if (session.type === "MATCH") return published ? { text: "Envoyée", style: PILLS.ok } : { text: "À faire", style: PILLS.warn };
  if (dayKey(session.date) !== today) return { text: "À venir", style: PILLS.priv };
  return { text: Number(hourLabel(session.date).split("h")[0]) >= 17 ? "Ce soir" : "Aujourd’hui", style: PILLS.vio };
}

function title(session: CalendarSession): string {
  if (session.type === "TRAINING") return "Entraînement";
  const place = session.home ? "domicile" : "extérieur";
  return `Match · ${session.opponent ?? "adversaire à préciser"} (${place})`;
}

// Présences de la séance. Pour un match : l'état de la convocation, comme sur la maquette.
function answers(session: CalendarSession, selected: string[] | undefined, now: Date): string {
  const { present, absent, noAnswer, rows } = session.summary;
  if (session.type === "MATCH" && session.date > now) {
    if (!selected) return "Convocation à envoyer";
    const waiting = rows.filter((r) => selected.includes(r.playerId) && r.status === "NO_ANSWER").length;
    return `${pluralize(selected.length, "convoqué")} · ${waiting === 0 ? "tous ont répondu" : `${waiting} sans réponse`}`;
  }
  return [pluralize(present, "présent"), pluralize(absent, "absent"), noAnswer > 0 ? `${noAnswer} sans réponse` : null].filter(Boolean).join(" · ");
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
  const callups = await getPublishedCallups(sessions.filter((s) => s.type === "MATCH").map((s) => s.id));
  const today = dayKey(now);

  return (
    <>
      <div className="flex items-center gap-2">
        <Link href={calendarHref(week.previous, teamId)} aria-label="Semaine précédente" className={arrow}>
          <ChevronLeft aria-hidden className="size-5" />
        </Link>
        <p className="grow text-center text-sm text-muted-foreground">{week.label}</p>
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
        const selected = callups.get(session.id);
        const status = statusOf(session, !!selected, today, now);
        const body = (
          <>
            <span className="flex items-center justify-between gap-2">
              <span className="px-2.5 py-1 text-[11px] leading-[14px] font-semibold text-muted-foreground">{dayTag(session.date)}</span>
              <span className={cn(pill, status.style)}>{status.text}</span>
            </span>
            <span className="text-[17px] leading-6 font-bold">{title(session)}</span>
            <span className="flex flex-wrap justify-between gap-x-3 text-[13px] leading-[19px]">
              {(showTeam || session.place) && (
                <span className="text-muted-foreground">{[showTeam ? session.teamName : null, session.place].filter(Boolean).join(" · ")}</span>
              )}
              <span className="font-semibold">{answers(session, selected, now)}</span>
            </span>
          </>
        );

        if (session.type === "MATCH") {
          return (
            <Link key={session.id} href={`/convocations/${session.id}`} className={cn(card, "border-[1.5px] border-primary/30 outline-none focus-visible:ring-3 focus-visible:ring-ring")}>
              {body}
              <span className="text-[13px] font-bold text-[#5a1fd1]">{session.date > now && !selected ? "Ouvrir le match et convoquer →" : "Ouvrir le match →"}</span>
            </Link>
          );
        }
        return (
          <article key={session.id} className={card}>
            {body}
            <details className="group">
              <summary className="flex h-9 w-fit cursor-pointer list-none items-center rounded-full border-[1.5px] border-[#e4e2ea] px-3.5 text-[13px] font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring">
                <span className="group-open:hidden">Voir les réponses</span>
                <span className="hidden group-open:inline">Masquer les réponses</span>
              </summary>
              <ul className="mt-2 flex flex-col gap-1.5">
                {[...session.summary.rows]
                  .sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status))
                  .map((row) => (
                    <li key={row.playerId} className="flex items-center justify-between gap-2 rounded-xl bg-background px-2.5 py-2">
                      <span className="flex items-center gap-2">
                        <Avatar userId={row.playerId} name={row.firstName} className="size-[26px] bg-secondary text-[11px] text-secondary-foreground" />
                        <span className="text-sm font-semibold">{row.firstName}</span>
                      </span>
                      <span className={cn("rounded-[10px] px-2.5 py-[3px] text-xs font-semibold", ANSWERS[row.status].style)}>{ANSWERS[row.status].text}</span>
                    </li>
                  ))}
              </ul>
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
