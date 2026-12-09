import { connection } from "next/server";

import { getVisiblePhotoKey } from "@/lib/photo-data";
import { requireAccess } from "@/lib/session";
import { getDownloadUrl } from "@/lib/storage";

// L'URL signée n'est générée qu'après le contrôle des droits. Refus : 404, jamais 403.
export async function GET(_request: Request, ctx: { params: Promise<{ userId: string }> }) {
  await connection();
  const { userId } = await ctx.params;
  const user = await requireAccess();
  const key = await getVisiblePhotoKey(user.id, userId);
  if (!key) return new Response(null, { status: 404 });
  // Gardée un peu moins longtemps que l'URL signée (5 min) vers laquelle elle renvoie.
  return new Response(null, { status: 307, headers: { Location: await getDownloadUrl(key), "Cache-Control": "private, max-age=240" } });
}
