"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { db } from "@/lib/db";
import { validateNewSession, type NewSessionFormState, type NewSessionInput } from "@/lib/new-session";
import { requireCoachTeam } from "@/lib/team";

// EF-14 : le coach ajoute un match ou un entraînement à SON équipe courante.
export async function createSessionAction(_prev: NewSessionFormState, formData: FormData): Promise<NewSessionFormState> {
  const { team } = await requireCoachTeam();
  const field = (name: string) => String(formData.get(name) ?? "");
  const values = { type: field("type"), date: field("date"), time: field("time"), opponent: field("opponent"), venue: field("venue"), place: field("place") };
  // Équipe changée dans un autre onglet : la séance ne part pas ailleurs que dans l'équipe affichée.
  if (field("teamId") !== team.id) return { message: "L'équipe affichée a changé. Recharge la page.", values };

  const result = validateNewSession(values as NewSessionInput, new Date());
  if (!result.ok) return { message: result.error, values };
  const session = await db.teamSession.create({ data: { teamId: team.id, ...result.data }, select: { id: true } });
  revalidatePath("/calendrier");
  revalidatePath("/accueil");
  redirect(`/calendrier/${session.id}`);
}
