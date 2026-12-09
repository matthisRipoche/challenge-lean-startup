import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { RosterGrid } from "@/components/roster-grid";
import { CardSection } from "@/components/ui/card-section";
import { sportLabel } from "@/lib/stat-templates";
import { requireAccess } from "@/lib/session";
import { getMyTeam, getRoster } from "@/lib/team";

import { CreerEquipeForm } from "./creer-equipe-form";
import { RejoindreForm } from "./rejoindre-form";

export default function EquipePage() {
  return (
    <Suspense>
      <Equipe />
    </Suspense>
  );
}

async function Equipe() {
  const user = await requireAccess();
  const team = await getMyTeam(user.id);

  if (team && user.role === "COACH") redirect("/equipe/gestion");

  if (team) {
    const roster = await getRoster(team.id);
    return (
      <AppShell back={{ href: "/accueil", label: "Accueil" }}>
        <div className="flex flex-col gap-1">
          <h1>Effectif de l&apos;équipe</h1>
          <p className="text-sm text-muted-foreground">{sportLabel(team.sport)}</p>
        </div>
        <RosterGrid roster={roster} />
      </AppShell>
    );
  }

  return (
    <AppShell back={{ href: "/accueil", label: "Accueil" }}>
      <div className="flex flex-col gap-1">
        <h1>{user.role === "COACH" ? "Crée ton équipe" : "Rejoins ton équipe"}</h1>
        <p className="text-sm text-muted-foreground">
          {user.role === "COACH" ? "Choisis ton sport. On prépare tes stats." : "Entre le code donné par ton coach."}
        </p>
      </div>
      <CardSection>{user.role === "COACH" ? <CreerEquipeForm /> : <RejoindreForm />}</CardSection>
    </AppShell>
  );
}
