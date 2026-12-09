import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { CardSection } from "@/components/ui/card-section";
import { requireAccess } from "@/lib/session";

import { CreerEquipeForm } from "../creer-equipe-form";
import { RejoindreForm } from "../rejoindre-form";

export default function AjouterEquipePage() {
  return (
    <Suspense>
      <Ajouter />
    </Suspense>
  );
}

async function Ajouter() {
  await connection();
  const user = await requireAccess();
  const isCoach = user.role === "COACH";
  return (
    <AppShell back={{ href: "/compte", label: "Mon profil" }}>
      <h1>{isCoach ? "Créer une équipe" : "Rejoindre une équipe"}</h1>
      <CardSection>{isCoach ? <CreerEquipeForm /> : <RejoindreForm />}</CardSection>
    </AppShell>
  );
}
