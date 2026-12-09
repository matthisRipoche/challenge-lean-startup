"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { setPhoto } from "@/lib/photo-data";
import { requireAccess } from "@/lib/session";
import { createUploadUrl } from "@/lib/storage";
import { isAllowedSize, keyBelongsTo, type UploadTarget } from "@/lib/storage-rules";

// Chacun ne touche qu'à sa propre photo : l'id vient de la session, jamais du navigateur.
export async function requestPhotoUploadAction(size: number): Promise<{ ok: true; target: UploadTarget } | { ok: false; error: string }> {
  const user = await requireAccess();
  if (typeof size !== "number" || !isAllowedSize("photo", size)) return { ok: false, error: "Cette photo est trop lourde." };
  return { ok: true, target: await createUploadUrl({ kind: "photo", teamId: user.id, contentType: "image/jpeg", size }) };
}

export async function savePhotoAction(key: unknown): Promise<{ ok: boolean }> {
  const user = await requireAccess();
  const parsed = z.string().max(200).safeParse(key);
  if (!parsed.success || !keyBelongsTo("photo", user.id, parsed.data)) return { ok: false };
  await setPhoto(user.id, parsed.data);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function removePhotoAction(): Promise<void> {
  const user = await requireAccess();
  await setPhoto(user.id, null);
  revalidatePath("/", "layout");
}
