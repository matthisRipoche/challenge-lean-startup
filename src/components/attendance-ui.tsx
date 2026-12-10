import { Dumbbell, Trophy } from "lucide-react";

import { ATTENDANCE_LABELS, type AttendanceRowStatus } from "@/lib/attendance";
import type { AttendanceSummary } from "@/lib/attendance-data";
import type { PlayerSession } from "@/lib/feeling-data";
import { hourLabel, pluralize } from "@/lib/format";

// Pastille de type de séance : le libellé est toujours écrit à côté (pas de pictogramme seul).
export function SessionIcon({ type }: { type: PlayerSession["type"] }) {
  const Icon = type === "MATCH" ? Trophy : Dumbbell;
  return (
    <span
      aria-hidden
      className={`flex size-11 shrink-0 items-center justify-center rounded-[14px] ${
        type === "MATCH" ? "bg-secondary text-secondary-foreground" : "bg-primary text-primary-foreground"
      }`}
    >
      <Icon className="size-[22px]" />
    </span>
  );
}

// « 15h · Domicile », « 19h » pour un entraînement.
export function sessionMeta(session: PlayerSession): string {
  const venue = session.type === "TRAINING" ? null : session.home ? "Domicile" : "Extérieur";
  return [hourLabel(session.date), venue, session.place].filter(Boolean).join(" · ");
}

const CHIP_BG: Record<AttendanceRowStatus, string> = {
  PRESENT: "bg-face-4",
  ABSENT: "bg-face-2",
  NO_ANSWER: "bg-face-3",
};

export function StatusChip({ status, label }: { status: AttendanceRowStatus | "TO_ANSWER"; label?: string }) {
  const bg = status === "TO_ANSWER" ? "bg-pending" : CHIP_BG[status];
  const text = label ?? (status === "TO_ANSWER" ? "À répondre" : ATTENDANCE_LABELS[status]);
  return <span className={`rounded-[10px] px-2.5 py-1 text-xs leading-4 font-medium whitespace-nowrap ${bg}`}>{text}</span>;
}

// Le décompte (EF-12) : « 7 présents · 2 absents · 3 sans réponse ».
export function countsLabel(summary: Pick<AttendanceSummary, "present" | "absent" | "noAnswer">): string {
  return `${pluralize(summary.present, "présent")} · ${pluralize(summary.absent, "absent")} · ${summary.noAnswer} sans réponse`;
}
