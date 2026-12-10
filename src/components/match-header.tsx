import { sessionMeta } from "@/components/attendance-ui";
import type { PlayerSession } from "@/lib/feeling-data";
import { sessionTitle } from "@/lib/feeling";
import { dayLabel } from "@/lib/format";
import { matchResult, scoreLabel } from "@/lib/score";

// En-tête noir d'un match (maquette) : date en vert, adversaire en titre. `children` : les stats de l'équipe.
export function MatchHeader({ session, label = "Match", children }: { session: PlayerSession; label?: string; children?: React.ReactNode }) {
  return (
    <header className="flex flex-col gap-1 rounded-2xl bg-foreground p-4 text-background">
      <span className="text-xs leading-4 font-semibold tracking-[0.04em] text-secondary uppercase">
        {label} · {dayLabel(session.date)}
      </span>
      <h1 className="text-2xl leading-8">{sessionTitle(session)}</h1>
      <span className="text-[13px] leading-[18px] opacity-80">{sessionMeta(session)}</span>
      {scoreLabel(session) && (
        <span className="mt-1 flex items-center gap-3">
          <span className="text-3xl leading-9 font-extrabold" aria-label={`Score : local ${session.scoreHome}, visiteur ${session.scoreAway}`}>
            {scoreLabel(session)}
          </span>
          <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-semibold text-secondary-foreground">{matchResult(session)}</span>
        </span>
      )}
      {children}
    </header>
  );
}
