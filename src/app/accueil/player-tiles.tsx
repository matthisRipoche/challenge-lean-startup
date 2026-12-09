import Link from "next/link";
import { ChartLine, Moon } from "lucide-react";

import { WeekBars } from "@/components/week";
import { getMyFeelings } from "@/lib/feeling-data";
import { lastDays } from "@/lib/feeling";
import { getMyStats } from "@/lib/stats-data";

const shortDay = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "Europe/Paris" });

// Deux repères du joueur : sa dernière réussite en match et son sommeil des 7 derniers jours. Lui seul les voit.
export async function PlayerTiles({ userId }: { userId: string }) {
  const [stats, feelings] = await Promise.all([getMyStats(userId), getMyFeelings(userId)]);
  const type = stats?.types.find((t) => t.mode === "SUCCESS");
  const points = (stats?.matches ?? []).flatMap((m) => {
    const value = type ? m.values[type.id] : undefined;
    return value && "rate" in value && value.rate !== null ? [{ date: m.session.date, rate: value.rate }] : [];
  });
  const last = points.at(-1);
  const days = lastDays(new Date(), 7).map((d) => ({ ...d, values: feelings.find((f) => f.day === d.day) }));
  const line = points.map((p, i) => `${points.length > 1 ? (i * 100) / (points.length - 1) : 50},${38 - p.rate * 34}`).join(" ");

  return (
    <div className="grid grid-cols-2 gap-2.5">
      <Link href="/stats?vue=matchs" className="flex flex-col justify-between gap-3 rounded-2xl border-[1.5px] border-primary/25 bg-card p-3.5">
        <span className="flex items-center gap-2.5">
          <ChartLine aria-hidden className="size-5 shrink-0" />
          <span className="flex flex-col">
            <span className="text-lg leading-6 font-bold">{last ? `${Math.round(last.rate * 100)} %` : "–"}</span>
            <span className="text-[11px] leading-4 text-muted-foreground">
              {last && type ? `${type.name.toLowerCase()} · ${shortDay.format(last.date)}` : "pas encore de match"}
            </span>
          </span>
        </span>
        {points.length > 1 && (
          <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden className="h-16 w-full">
            <polygon points={`0,40 ${line} 100,40`} className="fill-primary/20" />
            <polyline points={line} fill="none" className="stroke-primary" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          </svg>
        )}
      </Link>
      <Link href="/stats" className="flex flex-col justify-between gap-3 rounded-2xl bg-[#f1ffd0] p-3.5">
        <span className="flex items-center gap-2.5">
          <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full bg-card">
            <Moon className="size-4" />
          </span>
          <span className="flex flex-col">
            <span className="text-[15px] leading-5 font-bold">Sommeil</span>
            <span className="text-[11px] leading-4 text-muted-foreground">7 derniers jours</span>
          </span>
        </span>
        <WeekBars days={days} criterion="sleep" />
      </Link>
    </div>
  );
}
