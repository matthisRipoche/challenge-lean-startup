import { ArrowDown, ArrowUp, ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { Button, buttonVariants } from "@/components/ui/button";
import { CardSection } from "@/components/ui/card-section";
import { db } from "@/lib/db";
import { modeLabel } from "@/lib/stat-templates";
import { requireCoachTeam } from "@/lib/team";

import { archiveStatTypeAction, moveStatTypeAction } from "../actions";

export default function TypesPage() {
  return (
    <Suspense>
      <Types />
    </Suspense>
  );
}

// EF-20 : les types de stats de l'équipe, réservés au coach.
async function Types() {
  await connection();
  const { team } = await requireCoachTeam();
  const statTypes = await db.statType.findMany({ where: { teamId: team.id }, orderBy: { position: "asc" } });
  const active = statTypes.filter((type) => !type.archived);
  const archived = statTypes.filter((type) => type.archived);

  return (
    <AppShell back={{ href: "/accueil", label: "Accueil" }}>
      <h1>Types de stats</h1>

      <CardSection aria-label="Types de stats actifs">
        {active.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucun type pour l&apos;instant. Crées-en un.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {active.map((type, index) => (
              <li key={type.id} className="flex items-center gap-1">
                <Link href={`/equipe/gestion/types/${type.id}`} className="flex min-h-11 flex-1 items-center justify-between gap-2 py-2 text-sm">
                  <span>
                    <span className="block font-semibold">{type.name}</span>
                    <span className="text-muted-foreground">
                      {type.code} · {modeLabel(type.mode)}
                    </span>
                  </span>
                  <ChevronRight aria-hidden className="size-4 text-muted-foreground" />
                </Link>
                <form action={moveStatTypeAction.bind(null, type.id, "up")}>
                  <Button type="submit" variant="ghost" size="icon-lg" className="size-11" disabled={index === 0} aria-label={`Monter ${type.name}`}>
                    <ArrowUp />
                  </Button>
                </form>
                <form action={moveStatTypeAction.bind(null, type.id, "down")}>
                  <Button type="submit" variant="ghost" size="icon-lg" className="size-11" disabled={index === active.length - 1} aria-label={`Descendre ${type.name}`}>
                    <ArrowDown />
                  </Button>
                </form>
              </li>
            ))}
          </ul>
        )}
        <Link href="/equipe/gestion/types/nouveau" className={buttonVariants({ size: "lg" })}>
          <Plus data-icon="inline-start" />
          Nouveau type
        </Link>
      </CardSection>

      {archived.length > 0 && (
        <CardSection>
          <details>
            <summary className="flex min-h-11 cursor-pointer items-center text-base font-semibold">Archivés ({archived.length})</summary>
            <ul className="flex flex-col divide-y divide-border">
              {archived.map((type) => (
                <li key={type.id} className="flex items-center justify-between gap-2 py-1 text-sm">
                  <span>
                    <span className="block font-semibold">{type.name}</span>
                    <span className="text-muted-foreground">
                      {type.code} · {modeLabel(type.mode)}
                    </span>
                  </span>
                  <form action={archiveStatTypeAction.bind(null, type.id, false)}>
                    <Button type="submit" variant="outline" size="lg" className="h-11 rounded-lg text-sm">
                      Réactiver
                    </Button>
                  </form>
                </li>
              ))}
            </ul>
          </details>
        </CardSection>
      )}
    </AppShell>
  );
}
