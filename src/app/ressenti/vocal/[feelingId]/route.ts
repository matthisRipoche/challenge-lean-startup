import { connection } from "next/server";

import { requireAccess } from "@/lib/session";
import { getDownloadUrl } from "@/lib/storage";
import { getVoiceKeyFor } from "@/lib/voice-data";

// ENF-05 : l'URL signée n'est générée qu'après le contrôle des droits. Refus : 404, jamais 403.
export async function GET(_request: Request, ctx: { params: Promise<{ feelingId: string }> }) {
  await connection();
  const { feelingId } = await ctx.params;
  const user = await requireAccess();
  const key = await getVoiceKeyFor(user, feelingId);
  if (!key) return new Response(null, { status: 404 });
  return new Response(null, {
    status: 307,
    headers: { Location: await getDownloadUrl(key), "Cache-Control": "private, no-store" },
  });
}
