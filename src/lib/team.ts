import "server-only";

import { redirect } from "next/navigation";

import type { StatType, Team } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { generateInvitationCode } from "@/lib/invitation-code";
import { getSportTemplate } from "@/lib/stat-templates";
import { requireRole, type SessionUser } from "@/lib/session";

export function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: string }).code === "P2002";
}

// Une équipe par utilisateur (MVP) : le coach en est le créateur, un joueur en rejoint une.
export async function getMyTeam(userId: string): Promise<Team | null> {
  const member = await db.teamMember.findFirst({ where: { userId }, include: { team: true } });
  return member?.team ?? null;
}

// Coach membre d'une équipe, sinon redirection. Les actions et pages de gestion partent de là.
export async function requireCoachTeam(): Promise<{ user: SessionUser; team: Team }> {
  const user = await requireRole("COACH");
  const team = await getMyTeam(user.id);
  if (!team) redirect("/equipe");
  return { user, team };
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
  if (await getMyTeam(userId)) throw new Error("deja-dans-une-equipe");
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
              mode: type.mode,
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
): Promise<{ ok: true } | { ok: false; reason: "code-invalide" | "deja-membre" | "deja-dans-une-equipe" }> {
  const team = await db.team.findUnique({ where: { invitationCode: code }, select: { id: true } });
  if (!team) return { ok: false, reason: "code-invalide" };
  const current = await getMyTeam(userId);
  if (current) return { ok: false, reason: current.id === team.id ? "deja-membre" : "deja-dans-une-equipe" };
  try {
    await db.teamMember.create({ data: { teamId: team.id, userId } });
  } catch (error) {
    if (isUniqueViolation(error)) return { ok: false, reason: "deja-membre" };
    throw error;
  }
  return { ok: true };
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
  await db.teamMember.deleteMany({ where: { id: memberId, teamId, userId: { not: coachUserId } } });
}
