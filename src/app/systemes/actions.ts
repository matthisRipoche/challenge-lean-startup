"use server";

import { revalidatePath } from "next/cache";

import { validatePlaySystemTitle } from "@/lib/play-systems";
import { createPlaySystem } from "@/lib/play-systems-data";
import { createUploadUrl } from "@/lib/storage";
import { contentTypeForKey, isAllowedContentType, isAllowedSize, keyBelongsTo, normalizeContentType, type UploadTarget } from "@/lib/storage-rules";
import { requireCoachTeam } from "@/lib/team";

export type UploadRequestResult = { ok: true; target: UploadTarget } | { ok: false; error: string };
export type CreateResult = { ok: true } | { ok: false; error: string };

// EF-64 : l'équipe vient du profil du coach, jamais du client. Seuls le type et la taille passent ici :
// le fichier part directement du navigateur vers le stockage.
export async function requestPlaySystemUploadAction(input: { teamId: string; contentType: string; size: number }): Promise<UploadRequestResult> {
  const { team } = await requireCoachTeam();
  const contentType = typeof input?.contentType === "string" ? input.contentType : "";
  const size = typeof input?.size === "number" ? input.size : NaN;
  // L'écran dit « Pour <équipe> » : on refuse si l'équipe a changé dans un autre onglet.
  if (input?.teamId !== team.id) return { ok: false, error: "L'équipe affichée a changé. Recharge la page." };
  if (!isAllowedContentType("systeme", contentType)) return { ok: false, error: "Choisis une image PNG ou JPG, ou un PDF." };
  if (size === 0) return { ok: false, error: "Ce fichier est vide." };
  if (!isAllowedSize("systeme", size)) return { ok: false, error: "Ce fichier est trop lourd : 10 Mo au maximum." };
  const target = await createUploadUrl({ kind: "systeme", teamId: team.id, contentType, size });
  return { ok: true, target };
}

export async function createPlaySystemAction(input: { title: string; key: string; contentType: string }): Promise<CreateResult> {
  const { team } = await requireCoachTeam();
  const title = validatePlaySystemTitle(input?.title);
  if (!title.ok) return title;
  const key = typeof input.key === "string" ? input.key : "";
  const contentType = typeof input.contentType === "string" ? normalizeContentType(input.contentType) : "";
  if (!keyBelongsTo("systeme", team.id, key) || contentType !== contentTypeForKey(key)) {
    return { ok: false, error: "Ce fichier n'est pas valide. Recommence l'envoi." };
  }
  await createPlaySystem(team.id, { title: title.title, key, contentType });
  revalidatePath("/systemes");
  revalidatePath("/accueil");
  return { ok: true };
}
