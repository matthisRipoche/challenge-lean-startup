import "server-only";

import { db } from "@/lib/db";
import {
  canAnswerAttendance,
  summarizeAttendance,
  type AttendanceAnswer,
  type AttendanceRowStatus,
} from "@/lib/attendance";
import type { PlayerSession } from "@/lib/feeling-data";
import { findMySession } from "@/lib/team";

// Couche données des présences. La présence est une donnée d'équipe (volet jeu) : tous les profils
// de l'équipe voient les réponses. Aucune donnée de ressenti ici, aucun lien avec le ressenti.

export type AttendanceSummary = {
  present: number;
  absent: number;
  noAnswer: number;
  rows: { playerId: string; firstName: string; status: AttendanceRowStatus }[];
};

const SESSION_SELECT = { id: true, type: true, date: true, opponent: true, home: true, place: true, scoreHome: true, scoreAway: true } as const;

export type Period = { start: Date; end: Date };

// Séances de l'équipe de `start` (inclus) à `end` (exclu).
export async function getSessionsBetween(teamId: string, { start, end }: Period): Promise<PlayerSession[]> {
  return db.teamSession.findMany({
    where: { teamId, date: { gte: start, lt: end } },
    orderBy: { date: "asc" },
    select: SESSION_SELECT,
  });
}

// La prochaine séance de l'équipe (strictement après `now`).
export async function getNextSession(teamId: string, now: Date): Promise<PlayerSession | null> {
  return db.teamSession.findFirst({
    where: { teamId, date: { gt: now } },
    orderBy: { date: "asc" },
    select: SESSION_SELECT,
  });
}

// Décompte et réponse de chaque joueur de l'équipe, pour chaque séance demandée.
export async function getAttendanceSummaries(teamId: string, sessionIds: string[]): Promise<Map<string, AttendanceSummary>> {
  const result = new Map<string, AttendanceSummary>();
  if (sessionIds.length === 0) return result;
  const [members, answers] = await Promise.all([
    db.teamMember.findMany({
      where: { teamId, user: { role: "PLAYER" } },
      orderBy: { joinedAt: "asc" },
      select: { userId: true, user: { select: { firstName: true } } },
    }),
    db.attendance.findMany({
      where: { sessionId: { in: sessionIds }, session: { teamId } },
      select: { sessionId: true, playerId: true, status: true },
    }),
  ]);
  const names = new Map(members.map((m) => [m.userId, m.user.firstName]));
  const players = members.map((m) => ({ id: m.userId }));
  for (const sessionId of sessionIds) {
    const summary = summarizeAttendance(
      players,
      answers.filter((a) => a.sessionId === sessionId),
    );
    result.set(sessionId, {
      present: summary.present,
      absent: summary.absent,
      noAnswer: summary.noAnswer,
      rows: summary.rows.map((r) => ({ ...r, firstName: names.get(r.playerId) ?? "" })),
    });
  }
  return result;
}

export type CalendarSession = PlayerSession & { teamName: string; summary: AttendanceSummary };

// Les séances d'une période, de plusieurs équipes, par date. `teams` : des équipes dont l'utilisateur est membre.
export async function getCalendarSessions(
  teams: readonly { id: string; name: string }[],
  period: Period,
): Promise<CalendarSession[]> {
  const perTeam = await Promise.all(
    teams.map(async (team) => {
      const sessions = await getSessionsBetween(team.id, period);
      const summaries = await getAttendanceSummaries(
        team.id,
        sessions.map((s) => s.id),
      );
      return sessions.map((s) => ({ ...s, teamName: team.name, summary: summaries.get(s.id)! }));
    }),
  );
  return perTeam.flat().sort((a, b) => a.date.getTime() - b.date.getTime());
}

export type SaveAttendanceResult = "ok" | "inconnue" | "fermee";

// RG-21 : seule la réponse du joueur lui-même, pour une séance d'une de ses équipes, avant le début.
// Un second envoi met à jour (pas de doublon).
export async function saveAttendance(
  userId: string,
  sessionId: string,
  status: AttendanceAnswer,
  now: Date,
): Promise<SaveAttendanceResult> {
  const session = (await findMySession(userId, sessionId))?.session;
  if (!session) return "inconnue";
  if (!canAnswerAttendance(session.date, now)) return "fermee";
  await db.attendance.upsert({
    where: { sessionId_playerId: { sessionId: session.id, playerId: userId } },
    create: { sessionId: session.id, playerId: userId, status, answeredAt: now },
    update: { status, answeredAt: now },
  });
  return "ok";
}

// Les matchs dont la convocation est envoyée, avec les joueurs retenus.
export async function getPublishedCallups(sessionIds: string[]): Promise<Map<string, string[]>> {
  if (sessionIds.length === 0) return new Map();
  const rows = await db.teamSession.findMany({
    where: { id: { in: sessionIds }, callupsPublishedAt: { not: null } },
    select: { id: true, callups: { where: { selected: true }, select: { playerId: true } } },
  });
  return new Map(rows.map((r) => [r.id, r.callups.map((c) => c.playerId)]));
}
