import "server-only";

import type { CyclePhase } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { parisDay, type FeelingInput, type FeelingValues, type Level } from "@/lib/feeling";
import { deleteFile } from "@/lib/storage";

// Couche données du ressenti (schéma `mental`). Tout passe par le pseudonymId du joueur
// du profil : on ne lit ni n'écrit jamais la ligne d'un autre joueur. Rien n'est loggé.

export type MyFeeling = FeelingValues & {
  day: string;
  comment: string | null;
  cyclePhase: CyclePhase | null;
  createdAt: Date;
  // Jamais la clé du fichier : seulement de quoi l'écouter par /ressenti/vocal/<id>.
  voice: { id: string; seconds: number } | null;
};

export type PlayerSession = {
  id: string;
  type: "MATCH" | "TRAINING";
  date: Date;
  opponent: string | null;
  home: boolean | null;
  place?: string | null;
  scoreHome?: number | null;
  scoreAway?: number | null;
};

// Pas de consentement (ou consentement retiré) : pas de pseudonyme, donc pas de ressenti.
export async function getPseudonymId(userId: string): Promise<string | null> {
  const consent = await db.mentalConsent.findUnique({ where: { userId }, select: { pseudonymId: true, withdrawnAt: true } });
  if (!consent || consent.withdrawnAt) return null;
  return consent.pseudonymId;
}

export async function getMyFeelings(userId: string): Promise<MyFeeling[]> {
  const pseudonymId = await getPseudonymId(userId);
  if (!pseudonymId) return [];
  const rows = await db.feeling.findMany({ where: { pseudonymId }, orderBy: { day: "desc" } });
  return rows.map((row) => ({
    day: row.day,
    fatigue: row.fatigue as Level,
    pain: row.pain as Level,
    stress: row.stress as Level,
    motivation: row.motivation as Level,
    sleep: row.sleep as Level,
    comment: row.comment,
    cyclePhase: row.cyclePhase,
    createdAt: row.createdAt,
    voice: row.voiceKey ? { id: row.id, seconds: row.voiceSeconds ?? 0 } : null,
  }));
}

export async function getCycleEnabled(userId: string): Promise<boolean> {
  const pseudonymId = await getPseudonymId(userId);
  if (!pseudonymId) return false;
  const settings = await db.feelingSettings.findUnique({ where: { pseudonymId }, select: { cycleEnabled: true } });
  return settings?.cycleEnabled ?? false;
}

// Un seul ressenti par jour : le second envoi du jour met à jour (pas de doublon).
// `voice` : undefined garde la note vocale, null la supprime.
export async function saveFeeling(
  userId: string,
  input: FeelingInput,
  voice?: { key: string; seconds: number } | null,
): Promise<boolean> {
  const pseudonymId = await getPseudonymId(userId);
  if (!pseudonymId) return false;
  const data = {
    fatigue: input.fatigue,
    pain: input.pain,
    stress: input.stress,
    motivation: input.motivation,
    sleep: input.sleep,
    comment: input.comment || null,
    cyclePhase: input.cyclePhase ?? null,
    ...(voice !== undefined && { voiceKey: voice?.key ?? null, voiceSeconds: voice?.seconds ?? null }),
  };
  const day = parisDay(new Date());
  const where = { pseudonymId_day: { pseudonymId, day } };
  const previous = voice !== undefined ? await db.feeling.findUnique({ where, select: { voiceKey: true } }) : null;
  await db.feeling.upsert({ where, create: { pseudonymId, day, ...data }, update: data });
  // Le fichier remplacé ou supprimé ne reste pas dans le stockage.
  if (previous?.voiceKey && previous.voiceKey !== voice?.key) await deleteFile(previous.voiceKey);
  return true;
}
