import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { requireCoachTeam } from "@/lib/team";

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
  await requireCoachTeam();
  return (
    <AppShell back={{ href: "/systemes", label: "Systèmes de jeu" }}>
      <h1>Ajouter un système</h1>
      <PlaySystemForm />
    </AppShell>
  );
}
