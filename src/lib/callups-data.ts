import "server-only";

import { db } from "@/lib/db";
import type { AttendanceRowStatus } from "@/lib/attendance";
import { validateCallups, type CallupEntry } from "@/lib/callups";
import type { PlayerSession } from "@/lib/feeling-data";
import { findMySession } from "@/lib/team";

// Couche données des convocations. La justification d'un non-retenu n'est lue que par le joueur concerné
// (where playerId = moi) et par le coach de l'équipe (RG-22, RG-23). Aucun lien avec le ressenti.

export type MyCallup = { selected: boolean; justification: string | null };

// La convocation du joueur pour un match d'une de ses équipes : seulement SA ligne, seulement si elle est publiée.
// null si rien n'est publié (le filtre porte sur la requête, pas sur l'affichage).
export async function getMyCallup(userId: string, sessionId: string): Promise<MyCallup | null> {
  const team = (await findMySession(userId, sessionId))?.team;
  if (!team) return null;
  const row = await db.callup.findFirst({
    where: {
      sessionId,
      playerId: userId,
      session: { teamId: team.id, type: "MATCH", callupsPublishedAt: { not: null } },
    },
    select: { selected: true, justification: true },
  });
  if (!row) return null;
  return { selected: row.selected, justification: row.selected ? null : row.justification };
}

export type NextMatch = PlayerSession & { callupsPublished: boolean };

// Le prochain match de l'équipe (strictement après `now`).
export async function getNextMatch(teamId: string, now: Date): Promise<NextMatch | null> {
  const match = await db.teamSession.findFirst({
    where: { teamId, type: "MATCH", date: { gt: now } },
    orderBy: { date: "asc" },
    select: { id: true, type: true, date: true, opponent: true, home: true, place: true, scoreHome: true, scoreAway: true, callupsPublishedAt: true },
  });
  if (!match) return null;
  const { callupsPublishedAt, ...session } = match;
  return { ...session, callupsPublished: callupsPublishedAt !== null };
}

export type CallupEditorPlayer = {
  playerId: string;
  firstName: string;
  presence: AttendanceRowStatus;
  selected: boolean;
  justification: string;
};

export type CallupEditor = { session: PlayerSession; published: boolean; players: CallupEditorPlayer[] };

// Écran du coach : l'effectif, la réponse de présence de chacun et les convocations déjà publiées.
// Par défaut, tout le monde est retenu. null si ce n'est pas un match de cette équipe.
export async function getCallupEditor(teamId: string, sessionId: string): Promise<CallupEditor | null> {
  const session = await db.teamSession.findFirst({
    where: { id: sessionId, teamId, type: "MATCH" },
    select: { id: true, type: true, date: true, opponent: true, home: true, place: true, scoreHome: true, scoreAway: true, callupsPublishedAt: true },
  });
  if (!session) return null;
  const [members, attendances, callups] = await Promise.all([
    db.teamMember.findMany({
      where: { teamId, user: { role: "PLAYER" } },
      orderBy: { joinedAt: "asc" },
      select: { userId: true, user: { select: { firstName: true } } },
    }),
    db.attendance.findMany({ where: { sessionId }, select: { playerId: true, status: true } }),
    db.callup.findMany({ where: { sessionId }, select: { playerId: true, selected: true, justification: true } }),
  ]);
  const presence = new Map(attendances.map((a) => [a.playerId, a.status]));
  const existing = new Map(callups.map((c) => [c.playerId, c]));
  const { callupsPublishedAt, ...plain } = session;
  return {
    session: plain,
    published: callupsPublishedAt !== null,
    players: members.map((m) => {
      const previous = existing.get(m.userId);
      return {
        playerId: m.userId,
        firstName: m.user.firstName,
        presence: presence.get(m.userId) ?? "NO_ANSWER",
        selected: previous ? previous.selected : true,
        justification: previous?.justification ?? "",
      };
    }),
  };
}

export type PublishResult =
  | { ok: true }
  | { ok: false; reason: "inconnue" | "fermee" }
  | { ok: false; reason: "invalide"; error: string; playerIds: string[] };

// Publication atomique : toutes les lignes et la date de publication, ou rien. Une nouvelle publication
// remplace la précédente. Le match doit être un match de l'équipe du coach, pas encore commencé.
export async function publishCallups(teamId: string, sessionId: string, entries: CallupEntry[], now: Date): Promise<PublishResult> {
  const session = await db.teamSession.findFirst({
    where: { id: sessionId, teamId, type: "MATCH" },
    select: { id: true, date: true },
  });
  if (!session) return { ok: false, reason: "inconnue" };
  if (session.date.getTime() <= now.getTime()) return { ok: false, reason: "fermee" };

  const members = await db.teamMember.findMany({ where: { teamId, user: { role: "PLAYER" } }, select: { userId: true } });
  const check = validateCallups(
    entries,
    members.map((m) => m.userId),
  );
  if (!check.ok) return { ok: false, reason: "invalide", error: check.error, playerIds: check.playerIds };

  await db.$transaction(async (tx) => {
    await tx.callup.deleteMany({ where: { sessionId: session.id } });
    await tx.callup.createMany({
      data: entries.map((e) => ({
        sessionId: session.id,
        playerId: e.playerId,
        selected: e.selected,
        justification: e.selected ? null : (e.justification ?? "").trim(),
      })),
    });
    await tx.teamSession.update({ where: { id: session.id }, data: { callupsPublishedAt: now } });
  });
  return { ok: true };
}

export type CallupContext = { selected: number; total: number; publishedAt: Date; coachName: string | null };

// Autour de MA convocation : combien sont retenus (des nombres, jamais de noms ni les justifications des autres),
// quand elle a été publiée et par quel coach. null tant qu'elle n'est pas publiée ou si je n'y figure pas.
export async function getCallupContext(userId: string, sessionId: string): Promise<CallupContext | null> {
  if (!(await getMyCallup(userId, sessionId))) return null;
  const session = await db.teamSession.findUnique({ where: { id: sessionId }, select: { teamId: true, callupsPublishedAt: true } });
  if (!session?.callupsPublishedAt) return null;
  const [selected, total, coach] = await Promise.all([
    db.callup.count({ where: { sessionId, selected: true } }),
    db.callup.count({ where: { sessionId } }),
    db.teamMember.findFirst({ where: { teamId: session.teamId, user: { role: "COACH" } }, orderBy: { joinedAt: "asc" }, select: { user: { select: { firstName: true } } } }),
  ]);
  return { selected, total, publishedAt: session.callupsPublishedAt, coachName: coach?.user.firstName ?? null };
}
