"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { db } from "@/lib/db";
import { parseScore } from "@/lib/score";
import { requireRole } from "@/lib/session";
import { getCoachSessionTeam } from "@/lib/team";

export type ScoreFormState = { status: "ok" | "error"; message: string } | undefined;

// Le coach note le score d'un match de SON équipe. L'équipe vient du match, jamais du navigateur.
export async function saveScoreAction(_prev: ScoreFormState, formData: FormData): Promise<ScoreFormState> {
  await requireRole("COACH");
  const sessionId = z.string().min(1).max(64).safeParse(formData.get("sessionId"));
  const unknown: ScoreFormState = { status: "error", message: "Ce match n'existe pas." };
  if (!sessionId.success) return unknown;
  const { team } = await getCoachSessionTeam(sessionId.data);
  if (!team) return unknown;
  const score = parseScore(String(formData.get("scoreHome") ?? ""), String(formData.get("scoreAway") ?? ""));
  if (!score) return { status: "error", message: "Indique les deux scores, ou laisse les deux vides." };
  const { count } = await db.teamSession.updateMany({ where: { id: sessionId.data, teamId: team.id, type: "MATCH" }, data: score });
  if (count === 0) return unknown;
  revalidatePath("/", "layout");
  return { status: "ok", message: "Score enregistré." };
}
