import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import type { StatType, Team } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import type { PlayerSession } from "@/lib/feeling-data";
import { generateInvitationCode } from "@/lib/invitation-code";
import { getSportTemplate } from "@/lib/stat-templates";
import { requireRole, type SessionUser } from "@/lib/session";

export function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: string }).code === "P2002";
}

// Mémorise l'équipe affichée. Un cookie et non le localStorage : c'est le serveur qui filtre les données.
export const TEAM_COOKIE = "lucidd-equipe";

// Les équipes de l'utilisateur, dans l'ordre où il les a rejointes (un coach en est le créateur).
export async function listMyTeams(userId: string): Promise<Team[]> {
  const members = await db.teamMember.findMany({ where: { userId }, include: { team: true }, orderBy: { joinedAt: "asc" } });
  return members.map((member) => member.team);
}

// L'équipe choisie, si elle fait toujours partie des miennes. Le cookie n'ouvre jamais une autre équipe.
export async function getChosenTeam(teams: Team[]): Promise<Team | null> {
  if (teams.length <= 1) return teams[0] ?? null;
  const id = (await cookies()).get(TEAM_COOKIE)?.value;
  return teams.find((team) => team.id === id) ?? null;
}

// L'équipe courante. null sans équipe ; plusieurs équipes sans choix : écran de sélection.
export async function getMyTeam(userId: string): Promise<Team | null> {
  const teams = await listMyTeams(userId);
  const chosen = await getChosenTeam(teams);
  if (!chosen && teams.length > 0) redirect("/choisir-equipe");
  return chosen;
}

// La séance et son équipe, si c'est une de mes équipes. Sans cookie ni redirection : l'équipe vient de la séance.
export async function findMySession(userId: string, sessionId: string): Promise<{ session: PlayerSession; team: Team } | null> {
  const teams = await listMyTeams(userId);
  if (teams.length === 0) return null;
  const row = await db.teamSession.findFirst({
    where: { id: sessionId, teamId: { in: teams.map((team) => team.id) } },
    select: { id: true, type: true, date: true, opponent: true, home: true, place: true, scoreHome: true, scoreAway: true, teamId: true },
  });
  if (!row) return null;
  const { teamId, ...session } = row;
  const team = teams.find((t) => t.id === teamId);
  return team ? { session, team } : null;
}

// À appeler depuis une action serveur seulement (écriture d'un cookie).
export async function setCurrentTeam(teamId: string): Promise<void> {
  (await cookies()).set(TEAM_COOKIE, teamId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
  });
}

// Coach membre d'une équipe, sinon redirection. Les actions et pages de gestion partent de là.
export async function requireCoachTeam(): Promise<{ user: SessionUser; team: Team }> {
  const user = await requireRole("COACH");
  const team = await getMyTeam(user.id);
  if (!team) redirect("/equipe");
  return { user, team };
}

// Coach sur une séance précise : l'équipe est celle de la séance, null si ce n'est pas une des siennes.
export async function getCoachSessionTeam(sessionId: string): Promise<{ user: SessionUser; team: Team | null; type: PlayerSession["type"] | null }> {
  const user = await requireRole("COACH");
  const found = await findMySession(user.id, sessionId);
  return { user, team: found?.team ?? null, type: found?.session.type ?? null };
}

// null si le type n'appartient pas à cette équipe.
export async function getStatTypeForCoach(teamId: string, statTypeId: string): Promise<StatType | null> {
  return db.statType.findFirst({ where: { id: statTypeId, teamId } });
}

export async function isStatTypeUsed(statTypeId: string): Promise<boolean> {
  return (await db.statAction.count({ where: { statTypeId } })) > 0;
}

// Prénoms uniquement, aucune donnée mentale.
export async function getRoster(teamId: string) {
  return db.teamMember.findMany({
    where: { teamId },
    orderBy: { joinedAt: "asc" },
    select: { id: true, userId: true, user: { select: { firstName: true, role: true } } },
  });
}

export async function createTeamWithTypes(
  userId: string,
  input: { name: string; sport: string; typeCodes: string[] },
): Promise<{ id: string }> {
  // Copie des types du modèle : des lignes ordinaires, sans lien avec le modèle ensuite.
  const types = (getSportTemplate(input.sport)?.types ?? []).filter((type) => input.typeCodes.includes(type.code));

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await db.$transaction(async (tx) => {
        const team = await tx.team.create({
          data: { name: input.name, sport: input.sport, invitationCode: generateInvitationCode() },
          select: { id: true },
        });
        await tx.teamMember.create({ data: { teamId: team.id, userId } });
        if (types.length > 0) {
          await tx.statType.createMany({
            data: types.map((type, position) => ({
              teamId: team.id,
              name: type.name,
              code: type.code,
              position,
              archived: false,
            })),
          });
        }
        return team;
      });
    } catch (error) {
      if (!isUniqueViolation(error) || attempt === 4) throw error;
    }
  }
  throw new Error("code-indisponible");
}

export async function joinTeamByCode(
  userId: string,
  code: string,
): Promise<{ ok: true; teamId: string } | { ok: false; reason: "code-invalide" | "deja-membre" }> {
  const team = await db.team.findUnique({ where: { invitationCode: code }, select: { id: true } });
  if (!team) return { ok: false, reason: "code-invalide" };
  try {
    await db.teamMember.create({ data: { teamId: team.id, userId } });
  } catch (error) {
    if (isUniqueViolation(error)) return { ok: false, reason: "deja-membre" };
    throw error;
  }
  return { ok: true, teamId: team.id };
}

// EF-12 : l'ancien code ne marche plus.
export async function regenerateInvitationCode(teamId: string): Promise<void> {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      await db.team.update({ where: { id: teamId }, data: { invitationCode: generateInvitationCode() } });
      return;
    } catch (error) {
      if (!isUniqueViolation(error) || attempt === 4) throw error;
    }
  }
}

// EF-12 : retire seulement l'appartenance, jamais le coach lui-même ni un membre d'une autre équipe.
export async function removeMember(teamId: string, coachUserId: string, memberId: string): Promise<void> {
  const where = { id: memberId, teamId, userId: { not: coachUserId } };
  const member = await db.teamMember.findFirst({ where, select: { userId: true } });
  if (!member) return;
  // Ses choix de partage partent avec lui : s'il revient, rien n'est partagé.
  await db.sharingChoice.deleteMany({ where: { userId: member.userId, teamId } });
  await db.teamMember.deleteMany({ where });
}
