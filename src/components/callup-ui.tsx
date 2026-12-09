import Link from "next/link";
import { CalendarCheck, CalendarX, ChevronRight } from "lucide-react";

import { CALLUP_LABELS } from "@/lib/callups";
import type { MyCallup } from "@/lib/callups-data";

// La convocation du joueur : « Convoqué » ou « Non retenu » et, pour un non-retenu, SA justification.
// Reçoit uniquement la ligne du joueur (getMyCallup) : jamais celle d'un autre.
export function CallupCard({ callup, matchLine, href }: { callup: MyCallup; matchLine: string; href?: string }) {
  const Icon = callup.selected ? CalendarCheck : CalendarX;
  const body = (
    <>
      <span
        aria-hidden
        className={`flex size-11 shrink-0 items-center justify-center rounded-full ${
          callup.selected ? "bg-foreground text-secondary" : "bg-background text-foreground"
        }`}
      >
        <Icon className="size-[22px]" />
      </span>
      <span className="flex min-w-0 grow flex-col gap-0.5">
        <span className="text-base leading-[22px] font-semibold">{callup.selected ? CALLUP_LABELS.selected : CALLUP_LABELS.notSelected}</span>
        <span className="text-[13px] leading-[18px] first-letter:uppercase">{matchLine}</span>
        {!callup.selected && callup.justification && (
          <span className="pt-1 text-[13px] leading-[18px] text-muted-foreground">Ton coach dit : {callup.justification}</span>
        )}
      </span>
      {href && <ChevronRight aria-hidden className="size-5 shrink-0" />}
    </>
  );
  const className = `flex items-center gap-3.5 rounded-[20px] p-4 ${callup.selected ? "bg-secondary text-secondary-foreground" : "border border-border bg-card text-card-foreground"}`;
  return href ? (
    <Link href={href} aria-label="Ma convocation" className={className}>
      {body}
    </Link>
  ) : (
    <section aria-label="Ma convocation" className={className}>
      {body}
    </section>
  );
}
