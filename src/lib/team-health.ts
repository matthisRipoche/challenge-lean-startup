import "server-only";

import { db } from "@/lib/db";
import { coachViewOfFeeling, isAnythingShared, isLowForCoach, sortForCoach, type CoachFeelingView } from "@/lib/feeling-sharing";
import type { FeelingMomentValue } from "@/lib/feeling";
import { NOTHING_SHARED, type SharingState } from "@/lib/sharing";
import { requireCoachTeam } from "@/lib/team";
import { teamMood } from "@/lib/team-mood";

// Couche données de la santé de l'équipe (EF-60, EF-61). Réservée au coach de l'équipe.
// Le filtre de partage est appliqué ICI, avant de renvoyer quoi que ce soit : les composants ne
// reçoivent jamais une valeur non partagée. Le ressenti d'un joueur qui ne partage rien n'est
// même pas lu en base. Rien de ce qui est lu n'est loggé.

export type TeamHealthRow = { playerId: string; firstName: string; view: CoachFeelingView; low: boolean };

export type TeamHealth = {
  teamName: string;
  rows: TeamHealthRow[]; // déjà triées : bas partagés, partagés, non partagés
  mood: { average: number; players: number } | null;
};

export type PlayerSheet = {
  playerId: string;
  firstName: string;
  shared: boolean; // le joueur partage-t-il au moins une catégorie ? Sinon : « Non partagé »
  feelings: { moment: FeelingMomentValue; at: Date; view: CoachFeelingView; voice: { id: string; seconds: number } | null }[]; // du plus récent au plus ancien
};

const SHEET_FEELINGS = 4;

// Le coach ne voit que les ressentis des séances de SON équipe.
async function getSessionIds(teamId: string): Promise<string[]> {
  const sessions = await db.teamSession.findMany({ where: { teamId }, select: { id: true } });
  return sessions.map((s) => s.id);
}

async function getSharingByUser(teamId: string, userIds: string[]): Promise<Map<string, SharingState>> {
  const rows = await db.sharingChoice.findMany({
    where: { teamId, userId: { in: userIds } },
    select: { userId: true, globalMood: true, detail: true, comments: true, cycle: true },
  });
  return new Map(rows.map(({ userId, ...state }) => [userId, state]));
}

// Pseudonyme du joueur, seulement s'il a un consentement actif.
async function getPseudonymByUser(userIds: string[]): Promise<Map<string, string>> {
  const rows = await db.mentalConsent.findMany({
    where: { userId: { in: userIds }, withdrawnAt: null },
    select: { userId: true, pseudonymId: true },
  });
  return new Map(rows.map((r) => [r.userId, r.pseudonymId]));
}

// Refus (null) si le profil n'est pas le coach de cette équipe ; redirection si ce n'est pas un coach.
export async function getTeamHealth(teamId: string): Promise<TeamHealth | null> {
  const { team } = await requireCoachTeam();
  if (team.id !== teamId) return null;

  const members = await db.teamMember.findMany({
    where: { teamId, user: { role: "PLAYER" } },
    orderBy: { joinedAt: "asc" },
    select: { userId: true, user: { select: { firstName: true } } },
  });
  const userIds = members.map((m) => m.userId);
  const [sharingByUser, pseudonymByUser] = await Promise.all([getSharingByUser(teamId, userIds), getPseudonymByUser(userIds)]);

  // Seuls les joueurs qui partagent quelque chose ont leur dernier ressenti lu.
  const sharers = members.filter((m) => isAnythingShared(sharingByUser.get(m.userId) ?? NOTHING_SHARED));
  const pseudonymIds = sharers.map((m) => pseudonymByUser.get(m.userId)).filter((id): id is string => !!id);
  const latest = pseudonymIds.length
    ? await db.feeling.findMany({
        where: { pseudonymId: { in: pseudonymIds }, sessionId: { in: await getSessionIds(teamId) } },
        orderBy: { createdAt: "desc" },
        distinct: ["pseudonymId"],
      })
    : [];
  const latestByPseudonym = new Map(latest.map((f) => [f.pseudonymId, f]));

  const rows: TeamHealthRow[] = members.map((m) => {
    const sharing = sharingByUser.get(m.userId) ?? NOTHING_SHARED;
    const pseudonymId = pseudonymByUser.get(m.userId);
    const feeling = isAnythingShared(sharing) && pseudonymId ? (latestByPseudonym.get(pseudonymId) ?? null) : null;
    const view = coachViewOfFeeling(feeling, sharing);
    return { playerId: m.userId, firstName: m.user.firstName, view, low: isLowForCoach(view) };
  });

  // Tendance : uniquement les joueurs dont le coach voit déjà l'humeur. Y mettre aussi ceux qui ne
  // partagent pas (RG-15 « partagés ou non ») permettrait de déduire leur humeur : le coach connaît
  // les valeurs partagées, donc la moyenne lui donne le reste. Avec un seul non-partageant, c'est exact.
  const moodPoints = rows.flatMap((row) => {
    if (row.view.state !== "partage" || row.view.globalMood === undefined) return [];
    const feeling = latestByPseudonym.get(pseudonymByUser.get(row.playerId) ?? "");
    return feeling ? [{ playerId: row.playerId, createdAt: feeling.createdAt, mood: row.view.globalMood }] : [];
  });

  return { teamName: team.name, rows: sortForCoach(rows), mood: teamMood(moodPoints, new Date()) };
}

// null si le joueur n'est pas un joueur de l'équipe du coach.
export async function getPlayerSheet(teamId: string, playerId: string): Promise<PlayerSheet | null> {
  const { team } = await requireCoachTeam();
  if (team.id !== teamId) return null;
  const member = await db.teamMember.findFirst({
    where: { teamId, userId: playerId, user: { role: "PLAYER" } },
    select: { user: { select: { firstName: true } } },
  });
  if (!member) return null;

  const sharing = (await getSharingByUser(teamId, [playerId])).get(playerId) ?? NOTHING_SHARED;
  const pseudonymId = isAnythingShared(sharing) ? (await getPseudonymByUser([playerId])).get(playerId) : undefined;
  const rows = pseudonymId
    ? await db.feeling.findMany({ where: { pseudonymId, sessionId: { in: await getSessionIds(teamId) } }, orderBy: { createdAt: "desc" }, take: SHEET_FEELINGS })
    : [];

  // Rien de partagé : aucune ligne (ni date ni moment), on ne dit pas s'il existe un ressenti.
  const shared = isAnythingShared(sharing);
  // La note vocale ne sort que si le filtre l'a laissée passer, et sans sa clé de fichier.
  const feelings = rows.map((row) => {
    const view = coachViewOfFeeling(row, sharing);
    const voice = view.state === "partage" && view.voiceKey ? { id: row.id, seconds: row.voiceSeconds ?? 0 } : null;
    if (view.state === "partage") delete view.voiceKey;
    return { moment: row.moment, at: row.createdAt, view, voice };
  });
  return { playerId, firstName: member.user.firstName, shared, feelings };
}
