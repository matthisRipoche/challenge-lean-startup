import { connection } from "next/server";

import { getPlaySystemFileKey } from "@/lib/play-systems-data";
import { requireAccess } from "@/lib/session";
import { getDownloadUrl } from "@/lib/storage";
import { getMyTeam } from "@/lib/team";

// EF-65, ENF-05 : lecture limitée à l'équipe propriétaire (joueur ou coach). Autre équipe : 404, jamais 403.
// L'URL signée (5 minutes) n'est générée qu'après ce contrôle.
export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await ctx.params;
  const user = await requireAccess();
  const team = await getMyTeam(user.id);
  const file = team ? await getPlaySystemFileKey(team.id, id) : null;
  if (!file) return new Response(null, { status: 404 });
  return new Response(null, {
    status: 307,
    headers: { Location: await getDownloadUrl(file.key), "Cache-Control": "private, no-store" },
  });
}
