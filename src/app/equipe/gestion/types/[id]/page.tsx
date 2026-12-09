import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { CardSection } from "@/components/ui/card-section";
import { modeLabel } from "@/lib/stat-templates";
import { getStatTypeForCoach, isStatTypeUsed, requireCoachTeam } from "@/lib/team";

import { archiveStatTypeAction, deleteStatTypeAction, updateStatTypeAction } from "../../actions";
import { DeleteTypeForm } from "./delete-type-form";
import { EditTypeForm } from "./edit-type-form";

export default function TypePage({ params }: PageProps<"/equipe/gestion/types/[id]">) {
  return (
    <Suspense>
      <Type params={params} />
    </Suspense>
  );
}

async function Type({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { team } = await requireCoachTeam();
  const statType = await getStatTypeForCoach(team.id, id);
  if (!statType) notFound();
  const used = await isStatTypeUsed(statType.id);

  return (
    <AppShell back={{ href: "/equipe/gestion/types", label: "Types de stats" }}>
      <div className="flex flex-col gap-1">
        <h1>{statType.name}</h1>
        <p className="text-sm text-muted-foreground">
          {modeLabel(statType.mode)} · Le mode ne change pas
          {statType.archived ? " · Archivé" : ""}
        </p>
      </div>
      <CardSection>
        <EditTypeForm action={updateStatTypeAction.bind(null, statType.id)} name={statType.name} code={statType.code} />
      </CardSection>
      <CardSection>
        <form action={archiveStatTypeAction.bind(null, statType.id, !statType.archived)}>
          <Button type="submit" variant="outline" size="lg" className="w-full">
            {statType.archived ? "Réactiver" : "Archiver"}
          </Button>
        </form>
        <p className="text-[13px] text-muted-foreground">
          Un type archivé disparaît de la saisie, mais ses stats restent.
        </p>
        {used ? (
          <p className="text-[13px] text-muted-foreground">Ce type a déjà servi : tu peux l&apos;archiver, pas le supprimer.</p>
        ) : (
          <DeleteTypeForm action={deleteStatTypeAction.bind(null, statType.id)} />
        )}
      </CardSection>
    </AppShell>
  );
}
