import "server-only";

import { db } from "@/lib/db";
import { deleteFile } from "@/lib/storage";
import { keyBelongsTo } from "@/lib/storage-rules";

// Photo de profil (EF-07) : facultative, visible de la personne et de ses équipes.
// `User.image` contient la clé du fichier. Elle n'est jamais crue sur parole : seule une clé
// de photo rangée sous le compte lui-même est lue, quoi qu'il y ait dans la colonne.
export async function getPhotoKey(userId: string): Promise<string | null> {
  const user = await db.user.findUnique({ where: { id: userId }, select: { image: true } });
  return user?.image && keyBelongsTo("photo", userId, user.image) ? user.image : null;
}

// Clé de la photo de `userId` si `viewerId` a le droit de la voir : soi-même ou une équipe en commun.
export async function getVisiblePhotoKey(viewerId: string, userId: string): Promise<string | null> {
  if (viewerId !== userId) {
    const mine = await db.teamMember.findMany({ where: { userId: viewerId }, select: { teamId: true } });
    const shared = mine.length
      ? await db.teamMember.findFirst({ where: { userId, teamId: { in: mine.map((m) => m.teamId) } }, select: { id: true } })
      : null;
    if (!shared) return null;
  }
  return getPhotoKey(userId);
}

// Remplace la photo (null : la retire). L'ancien fichier ne reste pas dans le stockage.
export async function setPhoto(userId: string, key: string | null): Promise<void> {
  const previous = await getPhotoKey(userId);
  await db.user.update({ where: { id: userId }, data: { image: key } });
  if (previous && previous !== key) await deleteFile(previous);
}
