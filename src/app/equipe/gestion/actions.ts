"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/lib/db";
import type { FormState } from "@/lib/form-state";
import { isNameTaken, moveStatType } from "@/lib/stat-types";
import { getStatTypeForCoach, isStatTypeUsed, isUniqueViolation, regenerateInvitationCode, removeMember, requireCoachTeam } from "@/lib/team";
import { statTypeCreateSchema, statTypeUpdateSchema } from "@/lib/team-schemas";

const GESTION = "/equipe/gestion";
const TYPES = "/equipe/gestion/types";
const TAKEN = "Ce nom ou ce code existe déjà, même parmi les types archivés.";

export async function createStatTypeAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const { team } = await requireCoachTeam();
  const values = {
    name: String(formData.get("name") ?? ""),
    code: String(formData.get("code") ?? ""),
    mode: String(formData.get("mode") ?? ""),
  };
  const parsed = statTypeCreateSchema.safeParse(values);
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, values };

  const existing = await db.statType.findMany({ where: { teamId: team.id }, select: { name: true, position: true } });
  if (isNameTaken(existing.map((type) => type.name), parsed.data.name)) return { message: TAKEN, values };

  const position = existing.reduce((max, type) => Math.max(max, type.position + 1), 0);
  try {
    await db.statType.create({ data: { teamId: team.id, ...parsed.data, position, archived: false } });
  } catch (error) {
    if (isUniqueViolation(error)) return { message: TAKEN, values };
    throw error;
  }
  revalidatePath(TYPES);
  redirect(TYPES);
}

// Le mode n'est jamais lu ici : il ne change pas (RG-08).
export async function updateStatTypeAction(statTypeId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const { team } = await requireCoachTeam();
  const statType = await getStatTypeForCoach(team.id, statTypeId);
  if (!statType) redirect(TYPES);

  const values = { name: String(formData.get("name") ?? ""), code: String(formData.get("code") ?? "") };
  const parsed = statTypeUpdateSchema.safeParse(values);
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, values };

  const others = await db.statType.findMany({ where: { teamId: team.id, id: { not: statType.id } }, select: { name: true } });
  if (isNameTaken(others.map((type) => type.name), parsed.data.name)) return { message: TAKEN, values };

  try {
    await db.statType.update({ where: { id: statType.id }, data: { name: parsed.data.name, code: parsed.data.code } });
  } catch (error) {
    if (isUniqueViolation(error)) return { message: TAKEN, values };
    throw error;
  }
  revalidatePath(TYPES);
  redirect(TYPES);
}

export async function moveStatTypeAction(statTypeId: string, direction: "up" | "down"): Promise<void> {
  const { team } = await requireCoachTeam();
  if (!(await getStatTypeForCoach(team.id, statTypeId))) return;
  const active = await db.statType.findMany({
    where: { teamId: team.id, archived: false },
    select: { id: true, position: true },
    orderBy: { position: "asc" },
  });
  const updates = moveStatType(active, statTypeId, direction);
  if (updates.length === 0) return;
  await db.$transaction(updates.map((u) => db.statType.update({ where: { id: u.id }, data: { position: u.position } })));
  revalidatePath(TYPES);
}

export async function archiveStatTypeAction(statTypeId: string, archived: boolean): Promise<void> {
  const { team } = await requireCoachTeam();
  const statType = await getStatTypeForCoach(team.id, statTypeId);
  if (!statType) return;
  // Un type réactivé repasse en fin de liste.
  const last = archived
    ? null
    : await db.statType.aggregate({ where: { teamId: team.id, archived: false }, _max: { position: true } });
  await db.statType.update({
    where: { id: statType.id },
    data: archived ? { archived: true } : { archived: false, position: (last?._max.position ?? -1) + 1 },
  });
  revalidatePath(TYPES);
}

// RG-08 : un type utilisé ne se supprime pas, il s'archive.
export async function deleteStatTypeAction(statTypeId: string): Promise<FormState> {
  const { team } = await requireCoachTeam();
  const statType = await getStatTypeForCoach(team.id, statTypeId);
  if (!statType) redirect(TYPES);
  if (await isStatTypeUsed(statType.id)) {
    return { message: "Ce type a déjà servi : tu peux l'archiver, pas le supprimer." };
  }
  await db.statType.delete({ where: { id: statType.id } });
  revalidatePath(TYPES);
  redirect(TYPES);
}

// EF-12
export async function regenerateInvitationCodeAction(): Promise<void> {
  const { team } = await requireCoachTeam();
  await regenerateInvitationCode(team.id);
  revalidatePath(GESTION);
}

export async function removeMemberAction(memberId: string): Promise<void> {
  const { user, team } = await requireCoachTeam();
  await removeMember(team.id, user.id, memberId);
  revalidatePath(GESTION);
}
