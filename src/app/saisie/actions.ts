"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { addStatAction, deleteStatAction, markEntryDone, saveCoachReview, undoLastStatAction } from "@/lib/stat-entry-data";
import type { EntryResult, ReviewFormState } from "@/lib/stat-entry";
import { requireRole } from "@/lib/session";
import { getCoachSessionTeam } from "@/lib/team";

const id = z.string().min(1).max(64);
const tapSchema = z.object({
  sessionId: id,
  playerId: id,
  statTypeId: id,
  result: z.enum(["SUCCESS", "FAILURE"]).nullable(),
});

// Toutes ces actions sont réservées au coach : l'équipe vient du match, jamais de l'entrée.
// Aucune donnée de ressenti ici : seulement des actions de jeu.
function refresh() {
  revalidatePath("/saisie", "layout");
  revalidatePath("/stats", "layout");
}

const invalid: EntryResult = { ok: false, error: "Demande invalide." };
const unknownMatch: EntryResult = { ok: false, error: "Ce match n'existe pas." };

export async function addStatActionAction(input: unknown): Promise<EntryResult> {
  await requireRole("COACH");
  const parsed = tapSchema.safeParse(input);
  if (!parsed.success) return invalid;
  const { team } = await getCoachSessionTeam(parsed.data.sessionId);
  if (!team) return unknownMatch;
  const result = await addStatAction(team.id, parsed.data);
  if (result.ok) refresh();
  return result;
}

export async function undoLastStatActionAction(sessionId: unknown): Promise<EntryResult> {
  await requireRole("COACH");
  const parsed = id.safeParse(sessionId);
  if (!parsed.success) return invalid;
  const { team } = await getCoachSessionTeam(parsed.data);
  if (!team) return unknownMatch;
  const result = await undoLastStatAction(team.id, parsed.data);
  if (result.ok) refresh();
  return result;
}

export async function deleteStatActionAction(sessionId: unknown, actionId: unknown): Promise<EntryResult> {
  await requireRole("COACH");
  const session = id.safeParse(sessionId);
  const action = id.safeParse(actionId);
  if (!session.success || !action.success) return invalid;
  const { team } = await getCoachSessionTeam(session.data);
  if (!team) return unknownMatch;
  const result = await deleteStatAction(team.id, action.data);
  if (result.ok) refresh();
  return result;
}

export async function markEntryDoneAction(sessionId: unknown): Promise<EntryResult> {
  await requireRole("COACH");
  const parsed = id.safeParse(sessionId);
  if (!parsed.success) return invalid;
  const { team } = await getCoachSessionTeam(parsed.data);
  if (!team) return unknownMatch;
  const result = await markEntryDone(team.id, parsed.data);
  if (result.ok) refresh();
  return result;
}

// EF-57 : ressenti d'après-match du coach. Visible de lui seul.
export async function saveCoachReviewAction(_prev: ReviewFormState, formData: FormData): Promise<ReviewFormState> {
  await requireRole("COACH");
  const sessionId = id.safeParse(formData.get("sessionId"));
  if (!sessionId.success) return { status: "error", message: "Ce match n'existe pas." };
  const { team } = await getCoachSessionTeam(sessionId.data);
  if (!team) return { status: "error", message: "Ce match n'existe pas." };
  const result = await saveCoachReview(team.id, sessionId.data, Number(formData.get("rating")), formData.get("comment"));
  if (!result.ok) return { status: "error", message: result.error };
  revalidatePath("/saisie", "layout");
  return { status: "ok", message: "Ton avis est enregistré. Toi seul peux le voir." };
}
