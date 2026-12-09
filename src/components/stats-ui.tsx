import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { CardSection } from "@/components/ui/card-section";
import { sessionTitle } from "@/lib/feeling";
import { dayLabel } from "@/lib/format";
import type { RankedPlayer, StatsSession } from "@/lib/stats-data";
import { formatStat, type StatValue } from "@/lib/stats-compute";

// Ligne « match + valeur » d'une carte de stat. `value` absent : pas de stats (jamais un zéro).
export function MatchStatRow({ session, value, absentLabel = "Pas de stats sur ce match" }: { session: StatsSession; value: StatValue | undefined; absentLabel?: string }) {
  return (
    <li>
      <Link href={`/stats/match/${session.id}`} className="flex min-h-11 items-center justify-between gap-3">
        <span className="flex flex-col">
          <span className="text-sm font-medium">{sessionTitle(session)}</span>
          <span className="text-xs leading-4 text-muted-foreground first-letter:uppercase">{dayLabel(session.date)}</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className={value ? "text-[15px] font-semibold" : "text-sm text-muted-foreground"}>{value ? formatStat(value) : absentLabel}</span>
          <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        </span>
      </Link>
    </li>
  );
}

// Classement nominatif (coach seulement).
export function RankingList({ rows }: { rows: RankedPlayer[] }) {
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">Rien à classer pour l&apos;instant.</p>;
  return (
    <ol className="flex flex-col">
      {rows.map((row) => (
        <li key={row.playerId} className="flex min-h-9 items-center justify-between gap-3 text-sm">
          <span>
            <span className="inline-block w-6 font-semibold text-primary">{row.rank}</span>
            {row.firstName}
          </span>
          <span className="font-medium">{formatStat(row.stat)}</span>
        </li>
      ))}
    </ol>
  );
}

export function StatCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <CardSection aria-label={title}>
      <h2 className="text-[17px] leading-[23px]">{title}</h2>
      {children}
    </CardSection>
  );
}

export function EmptyStats() {
  return (
    <CardSection>
      <p className="text-sm text-muted-foreground">Pas encore de stats. Elles apparaissent quand ton coach a fini la saisie d&apos;un match.</p>
    </CardSection>
  );
}
