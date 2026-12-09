"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { CallupEntry, CallupFormState } from "@/lib/callups";
import { publishCallups } from "@/lib/callups-data";
import { requireRole } from "@/lib/session";
import { getCoachSessionTeam } from "@/lib/team";

const idSchema = z.string().min(1).max(64);

// EF-20 à EF-22 : le coach publie les convocations du match. L'équipe vient du match, jamais du formulaire.
// Rien n'est renvoyé ni loggé en dehors d'un message et des ids de joueurs à corriger.
export async function publishCallupsAction(_prev: CallupFormState, formData: FormData): Promise<CallupFormState> {
  await requireRole("COACH");

  const sessionId = idSchema.safeParse(formData.get("sessionId"));
  if (!sessionId.success) return { status: "error", message: "Ce match n'existe pas." };
  const { team } = await getCoachSessionTeam(sessionId.data);
  if (!team) return { status: "error", message: "Ce match n'existe pas." };

  const selectedIds = new Set(formData.getAll("selected").filter((v): v is string => typeof v === "string"));
  const entries: CallupEntry[] = formData
    .getAll("playerId")
    .filter((v): v is string => typeof v === "string")
    .map((playerId) => {
      const justification = formData.get(`justification-${playerId}`);
      return { playerId, selected: selectedIds.has(playerId), justification: typeof justification === "string" ? justification : "" };
    });

  const result = await publishCallups(team.id, sessionId.data, entries, new Date());
  if (!result.ok) {
    if (result.reason === "invalide") return { status: "error", message: result.error, playerIds: result.playerIds };
    if (result.reason === "fermee") return { status: "error", message: "Ce match a commencé : les convocations sont fermées." };
    return { status: "error", message: "Ce match n'existe pas." };
  }

  revalidatePath("/convocations", "layout");
  revalidatePath("/calendrier", "layout");
  revalidatePath("/accueil");
  return { status: "ok", message: "Convocations publiées. Chaque joueur voit la sienne." };
}
