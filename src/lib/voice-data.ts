import "server-only";

import { db } from "@/lib/db";
import { getPseudonymId } from "@/lib/feeling-data";
import { getMyTeam } from "@/lib/team";

// Qui peut écouter une note vocale : le joueur qui l'a enregistrée, ou le coach de son équipe si le joueur
// partage la catégorie « Commentaires » (RG-11), vérifié à chaque écoute. Sinon null.
export async function getVoiceKeyFor(user: { id: string; role: string }, feelingId: string): Promise<string | null> {
  const feeling = await db.feeling.findUnique({ where: { id: feelingId }, select: { pseudonymId: true, sessionId: true, voiceKey: true } });
  if (!feeling?.voiceKey) return null;

  if (user.role === "PLAYER") {
    return (await getPseudonymId(user.id)) === feeling.pseudonymId ? feeling.voiceKey : null;
  }
  if (user.role !== "COACH") return null;

  const team = await getMyTeam(user.id);
  const consent = await db.mentalConsent.findUnique({
    where: { pseudonymId: feeling.pseudonymId },
    select: { userId: true, withdrawnAt: true },
  });
  if (!team || !consent || consent.withdrawnAt) return null;
  const member = await db.teamMember.findFirst({
    where: { teamId: team.id, userId: consent.userId, user: { role: "PLAYER" } },
    select: { userId: true },
  });
  if (!member) return null;
  // La note d'une séance d'une autre équipe ne s'écoute pas ici.
  const session = await db.teamSession.findFirst({ where: { id: feeling.sessionId, teamId: team.id }, select: { id: true } });
  if (!session) return null;
  const sharing = await db.sharingChoice.findUnique({
    where: { userId_teamId: { userId: consent.userId, teamId: team.id } },
    select: { comments: true },
  });
  return sharing?.comments ? feeling.voiceKey : null;
}
