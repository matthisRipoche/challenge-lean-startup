import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { calendarHref } from "@/lib/attendance";
import type { MonthCell, monthView } from "@/lib/calendar";
import { dayLabel } from "@/lib/format";

const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"];
const DOT = { TRAINING: "bg-primary", MATCH: "border-[1.5px] border-foreground bg-secondary" } as const;
const DOT_LABEL = { TRAINING: "Entraînement", MATCH: "Match" } as const;
type SessionType = keyof typeof DOT;

type Props = {
  view: ReturnType<typeof monthView>;
  types: Map<string, Set<SessionType>>; // types de séance par jour
  selected: string;
  today: string;
  teamId: string | null;
};

// Le mois en grille (maquette « Mon agenda ») : un point par type de séance, le jour choisi entouré.
export function MonthCalendar({ view, types, selected, today, teamId }: Props) {
  const arrow = (day: string, label: string, Icon: typeof ChevronLeft) => (
    <Link href={calendarHref(day, teamId)} scroll={false} aria-label={label} className="flex size-11 items-center justify-center rounded-full bg-background">
      <Icon aria-hidden className="size-[18px]" />
    </Link>
  );

  const cell = ({ day, n, inMonth }: MonthCell) => {
    if (!inMonth) {
      return (
        <span key={day} aria-hidden className="flex h-[50px] flex-col items-center justify-center pb-3 text-sm font-medium text-muted-foreground/50">
          {n}
        </span>
      );
    }
    const dots = [...(types.get(day) ?? [])].sort();
    const name = [dayLabel(new Date(`${day}T12:00:00Z`)), ...dots.map((t) => DOT_LABEL[t].toLowerCase())].join(", ");
    return (
      <Link
        key={day}
        href={calendarHref(day, teamId)}
        scroll={false}
        aria-label={name}
        aria-current={day === selected ? "date" : undefined}
        className={`flex h-[50px] flex-col items-center justify-center gap-[3px] rounded-[14px] border-2 ${day === selected ? "border-primary" : "border-transparent"}`}
      >
        <span
          className={`flex size-7 items-center justify-center rounded-full text-sm ${day === today ? "bg-foreground text-background" : ""} ${
            day === today || dots.length > 0 ? "font-bold" : "font-medium"
          }`}
        >
          {n}
        </span>
        <span className={`flex h-[9px] items-center gap-0.5 ${day < today ? "opacity-45" : ""}`}>
          {dots.map((type) => (
            <span key={type} className={`size-[9px] rounded-full ${DOT[type]}`} />
          ))}
        </span>
      </Link>
    );
  };

  return (
    <div className="flex flex-col gap-1.5 rounded-[20px] bg-card p-3">
      <div className="flex items-center justify-between">
        {arrow(view.previous, "Mois précédent", ChevronLeft)}
        <span className="text-base leading-[22px] font-semibold">{view.label}</span>
        {arrow(view.next, "Mois suivant", ChevronRight)}
      </div>
      <div aria-hidden className="grid grid-cols-7 text-center text-xs leading-[18px] font-semibold text-muted-foreground">
        {WEEKDAYS.map((letter, i) => (
          <span key={i}>{letter}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-x-0.5 gap-y-1">{view.cells.map(cell)}</div>
      <div className="flex h-6 items-center justify-center gap-[18px] text-xs text-muted-foreground">
        {(["TRAINING", "MATCH"] as const).map((type) => (
          <span key={type} className="flex items-center gap-1.5">
            <span aria-hidden className={`size-2.5 rounded-full ${DOT[type]}`} />
            {DOT_LABEL[type]}
          </span>
        ))}
      </div>
    </div>
  );
}
