import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { CardSection } from "@/components/ui/card-section";
import { getSoleCoachTeams } from "@/lib/account-data";
import { pluralize } from "@/lib/format";
import { getSessionUser } from "@/lib/session";

import { DeleteForm } from "./delete-form";

export default function SupprimerPage() {
  return (
    <Suspense>
      <Supprimer />
    </Suspense>
  );
}

async function Supprimer() {
  await connection();
  const user = await getSessionUser();
  if (!user) redirect("/connexion");
  const teams = user.role === "COACH" ? await getSoleCoachTeams(user.id) : [];

  return (
    <AppShell back={{ href: "/compte", label: "Mon profil" }}>
      <h1>Supprimer mon compte</h1>
      <p className="text-sm leading-[21px]">
        Ton compte, ta photo, tes ressentis, tes notes vocales, tes stats, tes présences et tes convocations sont effacés. C&apos;est
        définitif : rien ne peut être récupéré.
      </p>
      {teams.length > 0 && (
        <CardSection aria-label="Équipes supprimées" className="border-2 border-destructive">
          <p className="font-bold">
            Tu es le seul coach : {teams.length > 1 ? "ces équipes seront supprimées" : "cette équipe sera supprimée"} aussi.
          </p>
          <ul className="flex flex-col gap-1 text-sm">
            {teams.map((team) => (
              <li key={team.id}>
                <b>{team.name}</b> · {pluralize(team.players, "joueur")}
              </li>
            ))}
          </ul>
          <p className="text-sm text-muted-foreground">
            Leurs joueurs perdent les matchs, stats, convocations et systèmes de jeu de l&apos;équipe. Leur compte et leur ressenti restent.
          </p>
        </CardSection>
      )}
      <a href="/compte/export" download className="flex min-h-11 items-center justify-center text-sm font-semibold text-link">
        Télécharger mes données d&apos;abord
      </a>
      <DeleteForm />
    </AppShell>
  );
}
