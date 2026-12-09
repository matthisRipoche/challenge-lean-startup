import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { CardSection } from "@/components/ui/card-section";
import { RosterGrid } from "@/components/roster-grid";
import { sportLabel } from "@/lib/stat-templates";
import { getRoster, requireCoachTeam } from "@/lib/team";

import { regenerateInvitationCodeAction, removeMemberAction } from "./actions";
import { CopyCodeButton } from "./copy-code-button";

export default function GestionPage() {
  return (
    <Suspense>
      <Gestion />
    </Suspense>
  );
}

async function Gestion() {
  const { team } = await requireCoachTeam();
  const roster = await getRoster(team.id);

  return (
    <AppShell back={{ href: "/accueil", label: "Accueil" }}>
      <div className="flex flex-col gap-1">
        <h1>Effectif de l&apos;équipe</h1>
        <p className="text-sm text-muted-foreground">{sportLabel(team.sport)}</p>
      </div>

      <section aria-label="Effectif" className="flex flex-col gap-2.5">
        <RosterGrid
          roster={roster}
          action={(member) => (
            <details className="w-full text-sm">
              <summary className="flex min-h-11 cursor-pointer items-center justify-center font-semibold text-link">Retirer</summary>
              <form action={removeMemberAction.bind(null, member.id)}>
                <Button type="submit" variant="destructive" size="lg" className="w-full" aria-label={`Oui, retirer ${member.user.firstName}`}>
                  Oui, retirer
                </Button>
              </form>
            </details>
          )}
        />
        {!roster.some((member) => member.user.role === "PLAYER") && <p className="text-sm text-muted-foreground">Aucun joueur pour l&apos;instant. Partage ton code.</p>}
      </section>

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
    </AppShell>
  );
}
