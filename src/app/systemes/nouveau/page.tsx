import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { listMyTeams, requireCoachTeam } from "@/lib/team";

import { PlaySystemForm } from "./play-system-form";

export default function NouveauSystemePage() {
  return (
    <Suspense>
      <Nouveau />
    </Suspense>
  );
}

// EF-64 : réservé au coach de l'équipe (un joueur est renvoyé vers l'accueil).
async function Nouveau() {
  await connection();
  const { user, team } = await requireCoachTeam();
  // Le système part dans l'équipe courante : à dire quand il y en a plusieurs.
  const severalTeams = (await listMyTeams(user.id)).length > 1;
  return (
    <AppShell back={{ href: "/systemes", label: "Systèmes de jeu" }}>
      <h1>Ajouter un système</h1>
      {severalTeams && <p className="text-sm font-semibold">Pour {team.name}</p>}
      <PlaySystemForm teamId={team.id} />
    </AppShell>
  );
}
