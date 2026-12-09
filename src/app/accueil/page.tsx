import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Suspense } from "react";

import { signOutAction } from "@/app/(auth)/connexion/actions";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { CardSection } from "@/components/ui/card-section";
import { getAuthMode } from "@/lib/auth-mode";
import { requireAccess } from "@/lib/session";
import { getMyTeam, getRoster } from "@/lib/team";

export default function AccueilPage() {
  return (
    <Suspense>
      <Accueil />
    </Suspense>
  );
}

async function Accueil() {
  const user = await requireAccess();
  const team = await getMyTeam(user.id);
  const isCoach = user.role === "COACH";
  const profileMode = getAuthMode() === "profil";
  const today = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" }).format(new Date());

  // Prototype : carte « Mon équipe » avec l'effectif en prénoms (aucune donnée mentale, EF-03).
  const roster = profileMode && team ? (await getRoster(team.id)).filter((m) => m.user.role === "PLAYER") : [];

  // EF-13 : sans équipe, on propose de rejoindre (joueur) ou de créer (coach).
  const teamLink = team
    ? { href: isCoach ? "/equipe/gestion" : "/equipe", title: "Mon équipe", text: team.name }
    : isCoach
      ? { href: "/equipe", title: "Crée ton équipe", text: "Choisis ton sport et invite tes joueurs." }
      : { href: "/equipe", title: "Rejoins une équipe", text: "Entre le code de ton coach pour voir tes stats." };

  return (
    <AppShell>
      <div className="flex flex-col gap-1">
        <h1>Salut {user.name}</h1>
        <p className="text-sm text-muted-foreground">
          {isCoach ? "Coach" : "Joueur"}
          {profileMode && <span className="first-letter:uppercase"> · {today}</span>}
        </p>
      </div>
      {profileMode ? (
        <CardSection>
          <span className="flex flex-col gap-1">
            <span className="font-semibold">Mon équipe</span>
            <span className="text-sm text-muted-foreground">{team ? team.name : "Pas encore d'équipe."}</span>
            {roster.length > 0 && <span className="text-sm">{roster.map((m) => m.user.firstName).join(", ")}</span>}
          </span>
        </CardSection>
      ) : (
        <>
          <CardSection>
            <Link href={teamLink.href} className="flex min-h-11 items-center justify-between gap-3">
              <span className="flex flex-col">
                <span className="font-semibold">{teamLink.title}</span>
                <span className="text-sm text-muted-foreground">{teamLink.text}</span>
              </span>
              <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
            </Link>
          </CardSection>
          <CardSection>
            <form action={signOutAction}>
              <Button type="submit" variant="outline" size="lg" className="w-full">
                Me déconnecter
              </Button>
            </form>
          </CardSection>
        </>
      )}
    </AppShell>
  );
}
