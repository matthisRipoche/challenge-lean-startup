import "server-only";

import { db } from "@/lib/db";
import {
  canAnswerAttendance,
  summarizeAttendance,
  weekBounds,
  type AttendanceAnswer,
  type AttendanceRowStatus,
} from "@/lib/attendance";
import type { PlayerSession } from "@/lib/feeling-data";
import { getMySession } from "@/lib/feeling-data";

// Couche données des présences. La présence est une donnée d'équipe (volet jeu) : tous les profils
// de l'équipe voient les réponses. Aucune donnée de ressenti ici, aucun lien avec le ressenti.

export type AttendanceSummary = {
  present: number;
  absent: number;
  noAnswer: number;
  rows: { playerId: string; firstName: string; status: AttendanceRowStatus }[];
};

const SESSION_SELECT = { id: true, type: true, date: true, opponent: true, home: true } as const;

// Séances du lundi au dimanche (Paris) de `now`, décalées de `weekOffset` semaines.
export async function getWeekSessions(teamId: string, now: Date, weekOffset = 0): Promise<PlayerSession[]> {
  const { start, end } = weekBounds(now, weekOffset);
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

export type SaveAttendanceResult = "ok" | "inconnue" | "fermee";

// RG-21 : seule la réponse du joueur lui-même, pour une séance de son équipe, avant le début.
// Un second envoi met à jour (pas de doublon).
export async function saveAttendance(
  userId: string,
  sessionId: string,
  status: AttendanceAnswer,
  now: Date,
): Promise<SaveAttendanceResult> {
  const session = await getMySession(userId, sessionId);
  if (!session) return "inconnue";
  if (!canAnswerAttendance(session.date, now)) return "fermee";
  await db.attendance.upsert({
    where: { sessionId_playerId: { sessionId: session.id, playerId: userId } },
    create: { sessionId: session.id, playerId: userId, status, answeredAt: now },
    update: { status, answeredAt: now },
  });
  return "ok";
}
