import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight, EyeOff } from "lucide-react";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { AuthShell } from "@/components/auth-shell";
import { Picto } from "@/components/picto";
import { RosterGrid } from "@/components/roster-grid";
import { CardSection } from "@/components/ui/card-section";
import { StatTiles } from "@/components/stats-ui";
import { sessionTitle } from "@/lib/feeling";
import { dayLabel, messageDateLabel } from "@/lib/format";
import { listPlaySystems } from "@/lib/play-systems-data";
import { getTeamStats } from "@/lib/stats-data";
import { getLatestMessage } from "@/lib/team-message-data";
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
    const [roster, stats, message, systems] = await Promise.all([
      getRoster(team.id),
      getTeamStats(user.id, false),
      getLatestMessage(team.id),
      listPlaySystems(team.id),
    ]);
    const last = stats?.matches.at(-1);
    const rates = last ? stats!.types : [];
    return (
      <AppShell>
        <div className="flex flex-col gap-1">
          <h1>
            Mon <span className="accent">équipe</span>
          </h1>
          <p className="text-sm text-muted-foreground">Les stats de l&apos;équipe et le message de ton coach.</p>
        </div>

        <section aria-label="Dernier match" className="flex flex-col gap-3 rounded-2xl bg-foreground p-4 text-background">
          {last ? (
            <>
              <span className="text-xs font-semibold tracking-[0.04em] text-secondary uppercase">Dernier match · {dayLabel(last.session.date)}</span>
              <Link href={`/stats/match/${last.session.id}`} className="text-xl font-bold italic">
                {sessionTitle(last.session)}
              </Link>
              <StatTiles types={rates} values={last.values} dark />
            </>
          ) : (
            <p className="text-sm">Les stats arrivent après ton premier match.</p>
          )}
          {message && (
            <Link href="/groupe" className="flex flex-col gap-1 rounded-xl bg-white/10 p-3">
              <span className="text-sm leading-[21px] whitespace-pre-line">{message.body}</span>
              <span className="text-xs text-input">Message du coach · {messageDateLabel(message.createdAt)}</span>
            </Link>
          )}
        </section>

        <section aria-labelledby="systemes" className="flex flex-col gap-2">
          <h2 id="systemes" className="text-[13px] font-semibold tracking-[0.04em] text-muted-foreground uppercase">
            Systèmes de jeu
          </h2>
          {systems.length === 0 ? (
            <p className="text-sm text-muted-foreground">Pas encore de système de jeu.</p>
          ) : (
            <CardSection className="gap-0 py-1">
              <ul className="flex flex-col divide-y divide-border">
                {systems.map((system) => (
                  <li key={system.id}>
                    <Link href={`/systemes/${system.id}`} className="flex min-h-14 items-center gap-3">
                      <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <Picto name="sifflet" />
                      </span>
                      <span className="flex grow flex-col">
                        <span className="text-[15px] font-semibold">{system.title}</span>
                        <span className="text-xs text-muted-foreground">{messageDateLabel(system.createdAt)}</span>
                      </span>
                      <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            </CardSection>
          )}
        </section>

        <section aria-labelledby="effectif" className="flex flex-col gap-2">
          <h2 id="effectif" className="text-[13px] font-semibold tracking-[0.04em] text-muted-foreground uppercase">
            Effectif de l&apos;équipe
          </h2>
          <RosterGrid roster={roster} />
        </section>

        <p className="flex items-start gap-2.5 rounded-2xl bg-muted/60 p-3.5 text-sm text-muted-foreground">
          <EyeOff aria-hidden className="mt-0.5 size-5 shrink-0" />
          Ici, rien de personnel : ton ressenti reste dans ton espace.
        </p>
      </AppShell>
    );
  }

  const isCoach = user.role === "COACH";
  return (
    <AuthShell>
      <div className="flex flex-col gap-1">
        <h1>
          Bienvenue, <span className="accent">{user.name}</span>
        </h1>
        <p className="text-sm text-muted-foreground">
          Ton compte est prêt. Il te reste à {isCoach ? "créer ton équipe" : "trouver ton équipe"}.
        </p>
      </div>
      <CardSection>{isCoach ? <CreerEquipeForm /> : <RejoindreForm />}</CardSection>
      <Link href="/accueil" className="mt-auto flex min-h-11 flex-col items-center justify-center text-center text-[13px]">
        <span className="font-semibold text-link underline">Continuer sans équipe</span>
        {!isCoach && <span className="text-muted-foreground">Tu peux déjà suivre ton ressenti.</span>}
      </Link>
    </AuthShell>
  );
}
