import { sessionMeta } from "@/components/attendance-ui";
import type { PlayerSession } from "@/lib/feeling-data";
import { sessionTitle } from "@/lib/feeling";
import { dayLabel } from "@/lib/format";

// En-tête noir d'un match (maquette) : date en vert, adversaire en titre. `children` : les stats de l'équipe.
export function MatchHeader({ session, label = "Match", children }: { session: PlayerSession; label?: string; children?: React.ReactNode }) {
  return (
    <header className="flex flex-col gap-1 rounded-2xl bg-foreground p-4 text-background">
      <span className="text-xs leading-4 font-semibold tracking-[0.04em] text-secondary uppercase">
        {label} · {dayLabel(session.date)}
      </span>
      <h1 className="text-2xl leading-8">{sessionTitle(session)}</h1>
      <span className="text-[13px] leading-[18px] opacity-80">{sessionMeta(session)}</span>
      {children}
    </header>
  );
}
