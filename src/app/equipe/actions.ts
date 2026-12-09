"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import type { FormState } from "@/lib/form-state";
import { createTeamSchema, joinTeamSchema } from "@/lib/team-schemas";
import { createTeamWithTypes, getMyTeam, joinTeamByCode } from "@/lib/team";
import { requireRole } from "@/lib/session";

// EF-10, EF-20 : le coach crée son équipe avec les types du modèle qu'il a gardés.
export async function createTeamAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRole("COACH");
  const values = {
    name: String(formData.get("name") ?? ""),
    sport: String(formData.get("sport") ?? ""),
  };
  const parsed = createTeamSchema.safeParse({
    ...values,
    typeCodes: formData.getAll("typeCodes").map(String),
  });
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, values };
  if (await getMyTeam(user.id)) return { message: "Tu as déjà une équipe.", values };

  await createTeamWithTypes(user.id, parsed.data);
  redirect("/equipe/gestion");
}

// EF-11 : le joueur rejoint avec le code. Même message pour un code inconnu ou invalide.
export async function joinTeamAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRole("PLAYER");
  const parsed = joinTeamSchema.safeParse({ code: String(formData.get("code") ?? "") });
  const invalid = { message: "Ce code ne marche pas. Vérifie-le avec ton coach." };
  if (!parsed.success) return invalid;

  const result = await joinTeamByCode(user.id, parsed.data.code);
  if (!result.ok) {
    if (result.reason === "deja-membre") return { message: "Tu es déjà dans cette équipe." };
    if (result.reason === "deja-dans-une-equipe") return { message: "Tu es déjà dans une autre équipe." };
    return invalid;
  }
  redirect("/accueil");
}
