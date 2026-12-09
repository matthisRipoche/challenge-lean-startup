import { ArrowDown, ArrowUp, ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { TeamSwitcher } from "@/components/team-switcher";
import { Button, buttonVariants } from "@/components/ui/button";
import { CardSection } from "@/components/ui/card-section";
import { db } from "@/lib/db";
import { modeLabel, sportLabel } from "@/lib/stat-templates";
import { getRoster, requireCoachTeam } from "@/lib/team";

import { archiveStatTypeAction, moveStatTypeAction, regenerateInvitationCodeAction, removeMemberAction } from "./actions";
import { CopyCodeButton } from "./copy-code-button";

export default function GestionPage() {
  return (
    <Suspense>
      <Gestion />
    </Suspense>
  );
}

async function Gestion() {
  const { user, team } = await requireCoachTeam();
  const [roster, statTypes] = await Promise.all([
    getRoster(team.id),
    db.statType.findMany({ where: { teamId: team.id }, orderBy: { position: "asc" } }),
  ]);
  const active = statTypes.filter((type) => !type.archived);
  const archived = statTypes.filter((type) => type.archived);
  const players = roster.filter((member) => member.userId !== user.id);

  return (
    <AppShell back={{ href: "/accueil", label: "Accueil" }}>
      <div className="flex flex-col gap-1">
        <h1>{team.name}</h1>
        <p className="text-sm text-muted-foreground">{sportLabel(team.sport)}</p>
      </div>
      <TeamSwitcher userId={user.id} />

      <CardSection aria-labelledby="code">
        <h2 id="code" className="text-base font-semibold">
          Code d&apos;invitation
        </h2>
        <p className="text-sm text-muted-foreground">Donne ce code à tes joueurs pour qu&apos;ils rejoignent l&apos;équipe.</p>
        <p className="rounded-2xl bg-background py-4 text-center text-3xl font-bold tracking-[0.3em]">{team.invitationCode}</p>
        <CopyCodeButton code={team.invitationCode} />
        <details className="text-sm">
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-link">Changer le code</summary>
          <form action={regenerateInvitationCodeAction} className="flex flex-col gap-3 pb-1">
            <p className="text-muted-foreground">L&apos;ancien code ne marchera plus. Les joueurs déjà dans l&apos;équipe restent.</p>
            <Button type="submit" variant="outline" size="lg">
              Oui, changer le code
            </Button>
          </form>
        </details>
      </CardSection>

      <CardSection aria-labelledby="effectif">
        <h2 id="effectif" className="text-base font-semibold">
          Effectif
        </h2>
        {players.length === 0 ? (
          <p className="text-sm text-muted-foreground">Personne pour l&apos;instant. Partage ton code.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {players.map((member) => (
              <li key={member.id} className="flex items-center justify-between gap-3 text-sm">
                <span className="min-h-11 py-3">{member.user.firstName}</span>
                <details className="text-right">
                  <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-link">Retirer</summary>
                  <form action={removeMemberAction.bind(null, member.id)} className="pb-2">
                    <Button type="submit" variant="destructive" size="lg">
                      Oui, retirer {member.user.firstName}
                    </Button>
                  </form>
                </details>
              </li>
            ))}
          </ul>
        )}
      </CardSection>

      <CardSection aria-labelledby="types">
        <h2 id="types" className="text-base font-semibold">
          Types de stats
        </h2>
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
