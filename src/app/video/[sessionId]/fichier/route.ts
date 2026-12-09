import { connection } from "next/server";

import { getDownloadUrl } from "@/lib/storage";
import { requireAccess } from "@/lib/session";
import { findMySession } from "@/lib/team";
import { getVideoKey } from "@/lib/video-data";

// ENF-05 : coach de l'équipe seulement. Joueur ou autre équipe : 404. L'URL signée vient après le contrôle.
export async function GET(_request: Request, ctx: { params: Promise<{ sessionId: string }> }) {
  await connection();
  const { sessionId } = await ctx.params;
  const user = await requireAccess();
  const team = user.role === "COACH" ? (await findMySession(user.id, sessionId))?.team : null;
  const key = team ? await getVideoKey(team.id, sessionId) : null;
  if (!key) return new Response(null, { status: 404 });
  return new Response(null, {
    status: 307,
    headers: { Location: await getDownloadUrl(key), "Cache-Control": "private, no-store" },
  });
}
