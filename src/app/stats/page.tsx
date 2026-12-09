import Link from "next/link";
import { ChevronRight, Users } from "lucide-react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { EmptyStats, MatchStatRow, StatCard } from "@/components/stats-ui";
import { TeamSwitcher } from "@/components/team-switcher";
import { CardSection } from "@/components/ui/card-section";
import { requireAccess } from "@/lib/session";
import { getMyStats } from "@/lib/stats-data";

export default function StatsPage() {
  return (
    <Suspense>
      <Stats />
    </Suspense>
  );
}

// EF-32, EF-33 : mes stats par match et mon évolution. Le coach va directement aux stats de l'équipe.
async function Stats() {
  await connection();
  const user = await requireAccess();
  if (user.role === "COACH") redirect("/stats/equipe");
  const data = await getMyStats(user.id);

  return (
    <AppShell>
      <h1>Mes stats</h1>
      <TeamSwitcher userId={user.id} />
      {!data || data.matches.length === 0 ? (
        <EmptyStats />
      ) : (
        data.types.map((type) => (
          <StatCard key={type.id} title={type.name}>
            <ul className="flex flex-col divide-y divide-border">
              {data.matches.map((m) => (
                <MatchStatRow key={m.session.id} session={m.session} value={m.played ? m.values[type.id] : undefined} />
              ))}
            </ul>
          </StatCard>
        ))
      )}
      <CardSection>
        <Link href="/stats/equipe" className="flex min-h-11 items-center justify-between gap-3">
          <span className="flex items-center gap-3">
            <Users aria-hidden className="size-5 text-primary" />
            <span className="font-semibold">Stats de l&apos;équipe</span>
          </span>
          <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
        </Link>
      </CardSection>
    </AppShell>
  );
}
