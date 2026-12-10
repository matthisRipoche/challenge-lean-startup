import "server-only";

import { db } from "@/lib/db";
import type { PlayerSession } from "@/lib/feeling-data";

// Vidéo de match : réservée au coach, toujours bornée à SON équipe (EF-41, EF-42).
// L'équipe vient du profil du coach, jamais d'un paramètre du client.

export type VideoScreen = { session: PlayerSession; hasVideo: boolean }; // jamais la clé du fichier

export async function getVideoScreen(teamId: string, sessionId: string): Promise<VideoScreen | null> {
  const match = await db.teamSession.findFirst({
    where: { id: sessionId, teamId, type: "MATCH" },
    select: { id: true, type: true, date: true, opponent: true, home: true, place: true, scoreHome: true, scoreAway: true, video: { select: { deletedAt: true } } },
  });
  if (!match) return null;
  const { video, ...session } = match;
  return { session, hasVideo: !!video && !video.deletedAt };
}

export async function getVideoKey(teamId: string, sessionId: string): Promise<string | null> {
  const video = await db.video.findFirst({ where: { sessionId, deletedAt: null, session: { teamId } }, select: { fileKey: true } });
  return video?.fileKey ?? null;
}

export async function createVideo(sessionId: string, fileKey: string): Promise<void> {
  await db.video.create({ data: { sessionId, fileKey, imageRightConfirmedAt: new Date() } });
}
