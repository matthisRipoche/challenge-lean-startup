"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getCycleEnabled, getMySession, getPseudonymId, saveFeeling } from "@/lib/feeling-data";
import { CRITERIA, feelingSchema, slugFromMoment } from "@/lib/feeling";
import type { FormState } from "@/lib/form-state";
import { requireRole } from "@/lib/session";
import { createUploadUrl } from "@/lib/storage";
import { isAllowedContentType, isAllowedSize, keyBelongsTo, type UploadTarget } from "@/lib/storage-rules";
import { getMyTeam } from "@/lib/team";
import { isValidVoiceSeconds } from "@/lib/voice";

const idSchema = z.string().min(1).max(64);
const momentSchema = z.enum(["BEFORE", "AFTER"]);

function text(formData: FormData, key: string): string | undefined {
  const value = formData.get(key);
  return typeof value === "string" && value.trim() !== "" ? value : undefined;
}

// EF-53 : adresse d'envoi de la note vocale. L'équipe vient du profil, jamais du client ;
// le son part directement du navigateur vers le stockage.
export async function requestVoiceUploadAction(input: {
  contentType: string;
  size: number;
}): Promise<{ ok: true; target: UploadTarget } | { ok: false; error: string }> {
  const user = await requireRole("PLAYER");
  const contentType = typeof input?.contentType === "string" ? input.contentType : "";
  const size = typeof input?.size === "number" ? input.size : NaN;
  const [team, pseudonymId] = await Promise.all([getMyTeam(user.id), getPseudonymId(user.id)]);
  if (!team || !pseudonymId) return { ok: false, error: "Ton ressenti n'est pas disponible pour ce profil." };
  if (!isAllowedContentType("voix", contentType) || !isAllowedSize("voix", size)) {
    return { ok: false, error: "Cette note vocale ne peut pas être envoyée." };
  }
  return { ok: true, target: await createUploadUrl({ kind: "voix", teamId: team.id, contentType, size }) };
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
  // Champ absent : la note existante est gardée. Vide : elle est supprimée. Sinon : une nouvelle note.
  const voiceKey = formData.get("voiceKey");
  let voice: { key: string; seconds: number } | null | undefined;
  if (voiceKey === "") voice = null;
  else if (typeof voiceKey === "string") {
    const seconds = Number(formData.get("voiceSeconds"));
    const team = await getMyTeam(user.id);
    if (!team || !keyBelongsTo("voix", team.id, voiceKey) || !isValidVoiceSeconds(seconds)) {
      return { message: "Cette note vocale n'est pas valide. Recommence." };
    }
    voice = { key: voiceKey, seconds };
  }
  const saved = await saveFeeling(user.id, session.id, moment.data, input, voice);
  if (!saved) return { message: "Ton ressenti n'est pas disponible pour ce profil." };

  revalidatePath("/ressenti", "layout");
  revalidatePath("/accueil");
  redirect(`/ressenti/${session.id}/${slugFromMoment(moment.data)}/merci`);
}
