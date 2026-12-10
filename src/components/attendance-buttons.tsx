import { Check, X } from "lucide-react";

import { answerAttendanceAction } from "@/app/calendrier/actions";
import type { AttendanceAnswer } from "@/lib/attendance";

const OPTIONS: { status: AttendanceAnswer; label: string; Icon: typeof Check; on: string }[] = [
  { status: "PRESENT", label: "Présent", Icon: Check, on: "bg-face-5" },
  { status: "ABSENT", label: "Absent", Icon: X, on: "bg-face-1" },
];

// EF-11 : répondre présent ou absent en 1 tap. Un formulaire par bouton : ça marche sans JavaScript,
// et un double tap ne crée pas de doublon (upsert côté serveur). Le pictogramme a toujours son libellé.
export function AttendanceButtons({ sessionId, current }: { sessionId: string; current: AttendanceAnswer | null }) {
  return (
    <div className="grid grid-cols-2 gap-2.5">
      {OPTIONS.map(({ status, label, Icon, on }) => (
        <form key={status} action={answerAttendanceAction}>
          <input type="hidden" name="sessionId" value={sessionId} />
          <input type="hidden" name="status" value={status} />
          <button
            type="submit"
            data-track="presence-repondre"
            aria-pressed={current === status}
            className={`flex h-[46px] w-full items-center justify-center gap-2 rounded-[14px] border-2 border-foreground text-[15px] font-semibold text-foreground ${
              current === status ? on : "bg-card"
            }`}
          >
            <Icon aria-hidden className="size-[18px]" strokeWidth={2.5} />
            {label}
          </button>
        </form>
      ))}
    </div>
  );
}
