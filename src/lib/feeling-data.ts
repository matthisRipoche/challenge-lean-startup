import "server-only";

import type { CyclePhase } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import type { FeelingInput, FeelingMomentValue, FeelingValues, Level } from "@/lib/feeling";
import { deleteFile } from "@/lib/storage";
import { getMyTeam } from "@/lib/team";

// Couche données du ressenti (schéma `mental`). Tout passe par le pseudonymId du joueur
// du profil : on ne lit ni n'écrit jamais la ligne d'un autre joueur. Rien n'est loggé.

export type MyFeeling = FeelingValues & {
  sessionId: string;
  moment: FeelingMomentValue;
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
  const rows = await db.feeling.findMany({ where: { pseudonymId }, orderBy: { createdAt: "desc" } });
  return rows.map((row) => ({
    sessionId: row.sessionId,
    moment: row.moment,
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

// Séances de l'équipe du joueur, de la plus ancienne à la plus récente.
export async function getMyTeamSessions(userId: string): Promise<PlayerSession[]> {
  const team = await getMyTeam(userId);
  if (!team) return [];
  return db.teamSession.findMany({
    where: { teamId: team.id },
    orderBy: { date: "asc" },
    select: { id: true, type: true, date: true, opponent: true, home: true },
  });
}

// null si la séance n'est pas celle de l'équipe du joueur.
export async function getMySession(userId: string, sessionId: string): Promise<PlayerSession | null> {
  const team = await getMyTeam(userId);
  if (!team) return null;
  return db.teamSession.findFirst({
    where: { id: sessionId, teamId: team.id },
    select: { id: true, type: true, date: true, opponent: true, home: true },
  });
}

// Un seul ressenti par séance et par moment : le second envoi met à jour (pas de doublon).
// `voice` : undefined garde la note vocale, null la supprime.
export async function saveFeeling(
  userId: string,
  sessionId: string,
  moment: FeelingMomentValue,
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
  const where = { pseudonymId_sessionId_moment: { pseudonymId, sessionId, moment } };
  const previous = voice !== undefined ? await db.feeling.findUnique({ where, select: { voiceKey: true } }) : null;
  await db.feeling.upsert({ where, create: { pseudonymId, sessionId, moment, ...data }, update: data });
  // Le fichier remplacé ou supprimé ne reste pas dans le stockage.
  if (previous?.voiceKey && previous.voiceKey !== voice?.key) await deleteFile(previous.voiceKey);
  return true;
}
