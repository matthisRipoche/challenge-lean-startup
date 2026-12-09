"use server";

import { revalidatePath } from "next/cache";

import { createMessage } from "@/lib/team-message-data";
import { validateMessage, type MessageFormState } from "@/lib/team-message";
import { requireCoachTeam } from "@/lib/team";

// EF-63 : l'équipe et l'auteur viennent du profil du coach, jamais du formulaire.
export async function postMessageAction(_prev: MessageFormState, formData: FormData): Promise<MessageFormState> {
  const { user, team } = await requireCoachTeam();
  const parsed = validateMessage(formData.get("body"));
  if (!parsed.ok) return { status: "error", message: parsed.error };
  // Équipe changée dans un autre onglet : le message ne part pas dans un autre groupe que celui affiché.
  if (formData.get("teamId") !== team.id) return { status: "error", message: "L'équipe affichée a changé. Recharge la page." };
  await createMessage(team.id, user.id, parsed.body);
  revalidatePath("/groupe");
  revalidatePath("/accueil");
  return { status: "ok", message: "C'est envoyé à ton équipe." };
}
