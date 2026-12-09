"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getCycleEnabled, getMySession, saveFeeling } from "@/lib/feeling-data";
import { CRITERIA, feelingSchema, slugFromMoment } from "@/lib/feeling";
import type { FormState } from "@/lib/form-state";
import { requireRole } from "@/lib/session";

const idSchema = z.string().min(1).max(64);
const momentSchema = z.enum(["BEFORE", "AFTER"]);

function text(formData: FormData, key: string): string | undefined {
  const value = formData.get(key);
  return typeof value === "string" && value.trim() !== "" ? value : undefined;
}

// EF-50 / EF-51 : enregistre le ressenti du joueur du profil, avant ou après une séance.
// Le joueur vient toujours de la session (jamais d'un id envoyé par le formulaire).
// Aucune valeur n'est renvoyée dans l'état du formulaire ni loggée.
export async function saveFeelingAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRole("PLAYER");

  const sessionId = idSchema.safeParse(formData.get("sessionId"));
  const moment = momentSchema.safeParse(formData.get("moment"));
  if (!sessionId.success || !moment.success) return { message: "Cette séance n'existe pas." };

  const raw: Record<string, unknown> = { comment: text(formData, "comment"), cyclePhase: text(formData, "cyclePhase") };
  for (const criterion of CRITERIA) raw[criterion] = formData.get(criterion);
  const parsed = feelingSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors = z.flattenError(parsed.error).fieldErrors;
    return {
      errors: fieldErrors,
      message: CRITERIA.some((c) => fieldErrors[c]) ? "Choisis un visage pour chaque ligne." : (fieldErrors.comment?.[0] ?? "Vérifie ce que tu as rempli."),
    };
  }

  const session = await getMySession(user.id, sessionId.data);
  if (!session) return { message: "Cette séance n'existe pas." };

  // La phase du cycle n'existe que si le joueur a activé ce suivi : le serveur le vérifie, pas seulement l'écran.
  const cycleEnabled = await getCycleEnabled(user.id);
  const input = cycleEnabled ? parsed.data : { ...parsed.data, cyclePhase: undefined };
  const saved = await saveFeeling(user.id, session.id, moment.data, input);
  if (!saved) return { message: "Ton ressenti n'est pas disponible pour ce profil." };

  revalidatePath("/ressenti", "layout");
  revalidatePath("/accueil");
  redirect(`/ressenti/${session.id}/${slugFromMoment(moment.data)}/merci`);
}
