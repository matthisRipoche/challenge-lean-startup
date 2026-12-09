import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { TeamSwitcher } from "@/components/team-switcher";
import { requireCoachTeam } from "@/lib/team";

import { SessionForm } from "./session-form";

export default function NouvelleSeancePage() {
  return (
    <Suspense>
      <Nouvelle />
    </Suspense>
  );
}

async function Nouvelle() {
  await connection();
  const { user, team } = await requireCoachTeam();
  return (
    <AppShell back={{ href: "/calendrier", label: "Calendrier" }}>
      <div className="flex flex-col gap-1">
        <h1>Nouvelle séance</h1>
        <p className="text-sm text-muted-foreground">Pour {team.name}</p>
      </div>
      <TeamSwitcher userId={user.id} />
      <SessionForm key={team.id} teamId={team.id} />
    </AppShell>
  );
}
