"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireAccess } from "@/lib/session";
import { listMyTeams, setCurrentTeam } from "@/lib/team";

// N'accepte qu'une équipe dont l'utilisateur est membre.
export async function chooseTeamAction(formData: FormData): Promise<void> {
  const user = await requireAccess();
  const id = formData.get("teamId");
  const team = (await listMyTeams(user.id)).find((t) => t.id === id);
  if (!team) return;
  await setCurrentTeam(team.id);
  revalidatePath("/", "layout");
  redirect("/accueil");
}

// Changement d'équipe sur place (EF-05, EF-06) : même contrôle, sans redirection.
export async function switchTeamAction(formData: FormData): Promise<void> {
  const user = await requireAccess();
  const id = formData.get("teamId");
  const team = (await listMyTeams(user.id)).find((t) => t.id === id);
  if (!team) return;
  await setCurrentTeam(team.id);
  revalidatePath("/", "layout");
}
