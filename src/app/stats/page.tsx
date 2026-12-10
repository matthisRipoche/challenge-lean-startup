import Link from "next/link";
import { ChevronRight, Users } from "lucide-react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { ForTodayCard } from "@/components/for-today-card";
import { EmptyStats, StatTiles } from "@/components/stats-ui";
import { CardSection } from "@/components/ui/card-section";
import { WeekGrid } from "@/components/week";
import { getMyFeelings } from "@/lib/feeling-data";
import { lastDays, sessionTitle } from "@/lib/feeling";
import { dayLabel } from "@/lib/format";
import { requireAccess } from "@/lib/session";
import { scoreLabel } from "@/lib/score";
import { getMyStats } from "@/lib/stats-data";

export default function StatsPage({ searchParams }: PageProps<"/stats">) {
  return (
    <Suspense>
      <Stats searchParams={searchParams} />
    </Suspense>
  );
}

// EF-32, EF-33, EF-56 : ma semaine (ressenti, pour moi seul) et mes matchs. Le coach va aux stats de l'équipe.
async function Stats({ searchParams }: { searchParams: PageProps<"/stats">["searchParams"] }) {
  await connection();
  const user = await requireAccess();
  if (user.role === "COACH") redirect("/stats/equipe");
  // L'onglet seul est dans l'URL, aucune valeur de ressenti.
  const matches = (await searchParams).vue === "matchs";

  return (
    <AppShell>
      <div className="flex flex-col gap-1">
        <h1>
          Mes <span className="accent">stats</span>
        </h1>
        <p className="text-sm text-muted-foreground">Ton ressenti et tes matchs, au même endroit.</p>
      </div>
      <nav aria-label="Vue" className="grid grid-cols-2 gap-1 rounded-full bg-card p-1">
        {[
          { href: "/stats", label: "Ma semaine", active: !matches },
          { href: "/stats?vue=matchs", label: "Mes matchs", active: matches },
        ].map(({ href, label, active }) => (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex h-11 items-center justify-center rounded-full text-sm font-semibold ${active ? "bg-foreground text-background" : "text-muted-foreground"}`}
          >
            {label}
          </Link>
        ))}
      </nav>
      {matches ? <Matches userId={user.id} /> : <Week userId={user.id} />}
    </AppShell>
  );
}

async function Week({ userId }: { userId: string }) {
  const feelings = await getMyFeelings(userId);
  const days = lastDays(new Date(), 7).map((d) => ({ ...d, values: feelings.find((f) => f.day === d.day) }));
  return (
    <>
      <CardSection aria-label="7 derniers jours">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold">7 derniers jours</h2>
          <Link href="/reglages" className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
            Qui voit quoi
          </Link>
        </div>
        <WeekGrid days={days} />
        <Link href="/ressenti/historique" className="flex min-h-11 items-center justify-center text-sm font-semibold text-link">
          Voir les 4 dernières semaines
        </Link>
      </CardSection>
      <ForTodayCard />
      <Link href="/ressenti" className="flex h-14 items-center justify-center rounded-full bg-foreground text-[15px] font-semibold text-background">
        Faire mon ressenti du jour
      </Link>
    </>
  );
}

async function Matches({ userId }: { userId: string }) {
  const data = await getMyStats(userId);
  return (
    <>
      {!data || data.matches.length === 0 ? (
        <EmptyStats />
      ) : (
        [...data.matches].reverse().map((m) => (
          <Link key={m.session.id} href={`/stats/match/${m.session.id}`} className="flex flex-col gap-2.5 rounded-2xl bg-card p-4">
            <span className="flex items-center justify-between gap-3">
              <span className="flex flex-col">
                <span className="text-xs text-muted-foreground first-letter:uppercase">{dayLabel(m.session.date)}</span>
                <span className="text-base font-bold">
                  {sessionTitle(m.session)}
                  {scoreLabel(m.session) && ` · ${scoreLabel(m.session)}`}
                </span>
              </span>
              <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
            </span>
            {m.played ? (
              <StatTiles types={data.types} values={m.values} />
            ) : (
              <span className="text-sm text-muted-foreground">Pas de stats sur ce match</span>
            )}
          </Link>
        ))
      )}
      <Link href="/stats/equipe" className="flex min-h-14 items-center gap-3 rounded-2xl bg-card px-4">
        <Users aria-hidden className="size-5 text-primary" />
        <span className="grow font-semibold">Stats de l&apos;équipe</span>
        <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
      </Link>
    </>
  );
}
