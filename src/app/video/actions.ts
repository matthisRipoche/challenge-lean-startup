"use server";

import { revalidatePath } from "next/cache";

import { createUploadUrl } from "@/lib/storage";
import { isAllowedContentType, isAllowedSize, keyBelongsTo, type UploadTarget } from "@/lib/storage-rules";
import { requireCoachTeam } from "@/lib/team";
import { createVideo, getVideoScreen } from "@/lib/video-data";

type Failure = { ok: false; error: string };

const NO_RIGHT = "Confirme d'abord que les équipes et l'arbitre sont informés.";

// Le match doit être celui de l'équipe du coach et ne pas avoir déjà de vidéo.
async function refusal(sessionId: unknown, confirmed: unknown): Promise<{ failure: Failure } | { teamId: string; sessionId: string }> {
  const { team } = await requireCoachTeam();
  const fail = (error: string) => ({ failure: { ok: false as const, error } });
  if (confirmed !== true) return fail(NO_RIGHT); // EF-40
  const screen = typeof sessionId === "string" ? await getVideoScreen(team.id, sessionId) : null;
  if (!screen) return fail("Ce match n'existe pas.");
  if (screen.hasVideo) return fail("Ce match a déjà une vidéo.");
  return { teamId: team.id, sessionId: screen.session.id };
}

// EF-41 : seuls le type et la taille passent ici. La vidéo part du navigateur vers le stockage.
export async function requestVideoUploadAction(input: {
  sessionId: string;
  contentType: string;
  size: number;
  imageRightConfirmed: boolean;
}): Promise<{ ok: true; target: UploadTarget } | Failure> {
  const checked = await refusal(input?.sessionId, input?.imageRightConfirmed);
  if ("failure" in checked) return checked.failure;
  const contentType = typeof input.contentType === "string" ? input.contentType : "";
  const size = typeof input.size === "number" ? input.size : NaN;
  if (!isAllowedContentType("video", contentType)) return { ok: false, error: "Choisis une vidéo MP4 ou MOV." };
  if (!isAllowedSize("video", size)) return { ok: false, error: "Cette vidéo est trop lourde : 500 Mo au maximum." };
  return { ok: true, target: await createUploadUrl({ kind: "video", teamId: checked.teamId, contentType, size }) };
}

export async function attachVideoAction(input: { sessionId: string; key: string; imageRightConfirmed: boolean }): Promise<{ ok: true } | Failure> {
  const checked = await refusal(input?.sessionId, input?.imageRightConfirmed);
  if ("failure" in checked) return checked.failure;
  const key = typeof input.key === "string" ? input.key : "";
  if (!keyBelongsTo("video", checked.teamId, key)) return { ok: false, error: "Ce fichier n'est pas valide. Recommence l'envoi." };
  await createVideo(checked.sessionId, key);
  revalidatePath(`/video/${checked.sessionId}`);
  return { ok: true };
}
