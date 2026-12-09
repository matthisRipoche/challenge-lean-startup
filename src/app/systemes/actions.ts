"use server";

import { revalidatePath } from "next/cache";

import { validatePlaySystemTitle } from "@/lib/play-systems";
import { createPlaySystem } from "@/lib/play-systems-data";
import { createUploadUrl } from "@/lib/storage";
import { contentTypeForKey, isAllowedContentType, isAllowedSize, keyBelongsTo, normalizeContentType, type UploadTarget } from "@/lib/storage-rules";
import { getCoachSessionTeam } from "@/lib/team";

export type UploadRequestResult = { ok: true; target: UploadTarget } | { ok: false; error: string };
export type CreateResult = { ok: true } | { ok: false; error: string };

// L'équipe vient du match, jamais d'un champ du client. null : pas un match d'une de mes équipes.
async function matchTeamId(sessionId: unknown): Promise<string | null> {
  const found = await getCoachSessionTeam(typeof sessionId === "string" ? sessionId : "");
  return found.team && found.type === "MATCH" ? found.team.id : null;
}

const NO_MATCH = { ok: false, error: "Ce match n'existe pas." } as const;

// EF-64 : réservé au coach du match. Seuls le type et la taille passent ici :
// le fichier part directement du navigateur vers le stockage.
export async function requestPlaySystemUploadAction(input: { sessionId: string; contentType: string; size: number }): Promise<UploadRequestResult> {
  const teamId = await matchTeamId(input?.sessionId);
  if (!teamId) return NO_MATCH;
  const contentType = typeof input.contentType === "string" ? input.contentType : "";
  const size = typeof input.size === "number" ? input.size : NaN;
  if (!isAllowedContentType("systeme", contentType)) return { ok: false, error: "Choisis une image PNG ou JPG, ou un PDF." };
  if (size === 0) return { ok: false, error: "Ce fichier est vide." };
  if (!isAllowedSize("systeme", size)) return { ok: false, error: "Ce fichier est trop lourd : 10 Mo au maximum." };
  const target = await createUploadUrl({ kind: "systeme", teamId, contentType, size });
  return { ok: true, target };
}

export async function createPlaySystemAction(input: { sessionId: string; title: string; key: string; contentType: string }): Promise<CreateResult> {
  const teamId = await matchTeamId(input?.sessionId);
  if (!teamId) return NO_MATCH;
  const title = validatePlaySystemTitle(input.title);
  if (!title.ok) return title;
  const key = typeof input.key === "string" ? input.key : "";
  const contentType = typeof input.contentType === "string" ? normalizeContentType(input.contentType) : "";
  if (!keyBelongsTo("systeme", teamId, key) || contentType !== contentTypeForKey(key)) {
    return { ok: false, error: "Ce fichier n'est pas valide. Recommence l'envoi." };
  }
  await createPlaySystem(teamId, input.sessionId, { title: title.title, key, contentType });
  revalidatePath(`/calendrier/${input.sessionId}`);
  return { ok: true };
}
