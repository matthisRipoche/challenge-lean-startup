import "server-only";

import { db } from "@/lib/db";
import type { PlayerSession } from "@/lib/feeling-data";
import { validateReview, validateStatTap, type EntryResult, type TapResult } from "@/lib/stat-entry";
import type { StatTypeInfo } from "@/lib/stats-compute";

// Couche données de la saisie : réservée au coach, toujours bornée à SON équipe. L'équipe vient du profil du coach,
// jamais d'un paramètre du client.

export type EntryAction = { id: string; playerId: string; statTypeId: string; result: TapResult; createdAt: Date };
export type EntryScreen = {
  session: PlayerSession & { entryDone: boolean };
  types: StatTypeInfo[];
  players: { id: string; firstName: string }[];
  actions: EntryAction[];
};

async function getTeamMatch(teamId: string, sessionId: string) {
  return db.teamSession.findFirst({
    where: { id: sessionId, teamId, type: "MATCH" },
    select: { id: true, type: true, date: true, opponent: true, home: true, place: true, scoreHome: true, scoreAway: true, entryDoneAt: true },
  });
}

// Joueurs de l'équipe, sans ceux qui ne sont pas retenus quand les convocations sont publiées.
export async function getEntryScreen(teamId: string, sessionId: string): Promise<EntryScreen | null> {
  const match = await getTeamMatch(teamId, sessionId);
  if (!match) return null;
  const [types, members, notSelected, actions] = await Promise.all([
    db.statType.findMany({ where: { teamId, archived: false }, orderBy: { position: "asc" }, select: { id: true, name: true, code: true } }),
    db.teamMember.findMany({ where: { teamId, user: { role: "PLAYER" } }, orderBy: { joinedAt: "asc" }, select: { userId: true, user: { select: { firstName: true } } } }),
    db.callup.findMany({ where: { sessionId, selected: false, session: { callupsPublishedAt: { not: null } } }, select: { playerId: true } }),
    db.statAction.findMany({ where: { sessionId }, orderBy: { createdAt: "asc" }, select: { id: true, playerId: true, statTypeId: true, result: true, createdAt: true } }),
  ]);
  const out = new Set(notSelected.map((c) => c.playerId));
  const { entryDoneAt, ...session } = match;
  return {
    session: { ...session, entryDone: entryDoneAt !== null },
    types,
    players: members.filter((m) => !out.has(m.userId)).map((m) => ({ id: m.userId, firstName: m.user.firstName })),
    actions,
  };
}

export async function addStatAction(
  teamId: string,
  input: { sessionId: string; playerId: string; statTypeId: string; result: TapResult },
): Promise<EntryResult> {
  const match = await getTeamMatch(teamId, input.sessionId);
  if (!match) return { ok: false, error: "Ce match n'existe pas." };
  const [member, type, callup] = await Promise.all([
    db.teamMember.findFirst({ where: { teamId, userId: input.playerId, user: { role: "PLAYER" } }, select: { id: true } }),
    db.statType.findFirst({ where: { id: input.statTypeId, teamId }, select: { archived: true } }),
    db.callup.findFirst({ where: { sessionId: input.sessionId, playerId: input.playerId, session: { callupsPublishedAt: { not: null } } }, select: { selected: true } }),
  ]);
  if (!member) return { ok: false, error: "Ce joueur n'est pas dans l'équipe." };
  if (callup?.selected === false) return { ok: false, error: "Ce joueur n'est pas retenu pour ce match." };
  if (!type) return { ok: false, error: "Ce type de stat n'existe pas." };
  const tap = validateStatTap(type);
  if (!tap.ok) return tap;
  await db.statAction.create({ data: { sessionId: input.sessionId, playerId: input.playerId, statTypeId: input.statTypeId, result: input.result } });
  return { ok: true };
}

// Correction d'une stat saisie (EF-31) : seulement une action d'un match de l'équipe.
export async function deleteStatAction(teamId: string, actionId: string): Promise<EntryResult> {
  const action = await db.statAction.findFirst({ where: { id: actionId, session: { teamId } }, select: { id: true } });
  if (!action) return { ok: false, error: "Cette stat n'existe pas." };
  await db.statAction.delete({ where: { id: action.id } });
  return { ok: true };
}

// La saisie est terminée : les stats deviennent visibles des joueurs.
export async function markEntryDone(teamId: string, sessionId: string): Promise<EntryResult> {
  const { count } = await db.teamSession.updateMany({ where: { id: sessionId, teamId, type: "MATCH" }, data: { entryDoneAt: new Date() } });
  return count === 0 ? { ok: false, error: "Ce match n'existe pas." } : { ok: true };
}

export async function getCoachReview(teamId: string, sessionId: string): Promise<{ rating: number; comment: string | null } | null> {
  return db.coachMatchReview.findFirst({ where: { sessionId, session: { teamId } }, select: { rating: true, comment: true } });
}

// Un seul avis par match. Jamais lu par une page joueur.
export async function saveCoachReview(teamId: string, sessionId: string, rating: unknown, comment: unknown): Promise<EntryResult> {
  const review = validateReview(rating, comment);
  if (!review.ok) return review;
  const match = await getTeamMatch(teamId, sessionId);
  if (!match) return { ok: false, error: "Ce match n'existe pas." };
  await db.coachMatchReview.upsert({
    where: { sessionId },
    create: { sessionId, rating: review.rating, comment: review.comment },
    update: { rating: review.rating, comment: review.comment },
  });
  return { ok: true };
}

// Où en est la saisie de chaque match : joueurs notés sur les joueurs retenus, et vidéo jointe.
export type EntryProgress = { entered: number; total: number; video: boolean };

export async function getEntryProgress(teamId: string, sessionIds: string[]): Promise<Map<string, EntryProgress>> {
  if (sessionIds.length === 0) return new Map();
  const [members, sessions] = await Promise.all([
    db.teamMember.findMany({ where: { teamId, user: { role: "PLAYER" } }, select: { userId: true } }),
    db.teamSession.findMany({
      where: { id: { in: sessionIds }, teamId },
      select: {
        id: true,
        callupsPublishedAt: true,
        video: { select: { deletedAt: true } },
        callups: { where: { selected: false }, select: { playerId: true } },
        actions: { distinct: ["playerId"], select: { playerId: true } },
      },
    }),
  ]);
  return new Map(
    sessions.map((s) => {
      const out = new Set(s.callupsPublishedAt ? s.callups.map((c) => c.playerId) : []);
      const players = new Set(members.map((m) => m.userId).filter((id) => !out.has(id)));
      const entered = s.actions.filter((a) => players.has(a.playerId)).length;
      return [s.id, { entered, total: players.size, video: !!s.video && !s.video.deletedAt }];
    }),
  );
}
