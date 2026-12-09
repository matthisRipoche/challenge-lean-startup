import Link from "next/link";
import { ChevronRight, FileText, Plus } from "lucide-react";
import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { TeamSwitcher } from "@/components/team-switcher";
import { buttonVariants } from "@/components/ui/button";
import { CardSection } from "@/components/ui/card-section";
import { messageDateLabel } from "@/lib/format";
import { listPlaySystems } from "@/lib/play-systems-data";
import { requireAccess } from "@/lib/session";
import { getMyTeam } from "@/lib/team";

export default function SystemesPage() {
  return (
    <Suspense>
      <Systemes />
    </Suspense>
  );
}

// EF-64 / EF-65 : le coach ajoute, toute l'équipe lit. Donnée d'équipe, sans lien avec le ressenti.
async function Systemes() {
  await connection();
  const user = await requireAccess();
  const team = await getMyTeam(user.id);
  const systems = team ? await listPlaySystems(team.id) : [];
  const isCoach = user.role === "COACH";

  return (
    <AppShell back={{ href: "/accueil", label: "Accueil" }}>
      <h1>Systèmes de jeu</h1>
      <TeamSwitcher userId={user.id} />
      {isCoach && team && (
        <Link href="/systemes/nouveau" className={buttonVariants({ size: "lg" })}>
          <Plus aria-hidden data-icon="inline-start" />
          Ajouter un système
        </Link>
      )}
      {systems.length === 0 ? (
        <p className="text-sm text-muted-foreground">{isCoach ? "Ajoute ton premier schéma." : "Pas encore de système de jeu."}</p>
      ) : (
        systems.map((system) => (
          <CardSection key={system.id}>
            <Link href={`/systemes/${system.id}`} className="flex min-h-11 items-center gap-3">
              {system.contentType === "application/pdf" ? (
                <span aria-hidden className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
                  <FileText className="size-7" />
                </span>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- fichier privé servi par redirection signée
                <img src={`/systemes/${system.id}/fichier`} alt={`Schéma : ${system.title}`} className="size-16 shrink-0 rounded-xl bg-muted object-cover" />
              )}
              <span className="flex grow flex-col gap-0.5">
                <span className="font-semibold">{system.title}</span>
                <span className="text-xs leading-4 text-muted-foreground">{messageDateLabel(system.createdAt)}</span>
              </span>
              <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
            </Link>
          </CardSection>
        ))
      )}
    </AppShell>
  );
}
