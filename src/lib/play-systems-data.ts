import "server-only";

import { db } from "@/lib/db";

// Jamais de fileKey dans la vue : la lecture passe par /systemes/[id]/fichier.
export type PlaySystemView = { id: string; title: string; contentType: string; createdAt: Date };

const viewSelect = { id: true, title: true, contentType: true, createdAt: true } as const;

// Toutes les requêtes filtrent sur l'équipe (ENF-05). L'appelant donne l'équipe du match ou les siennes.
export async function listPlaySystems(teamId: string, sessionId: string): Promise<PlaySystemView[]> {
  return db.playSystem.findMany({ where: { teamId, sessionId }, orderBy: { createdAt: "desc" }, select: viewSelect });
}

export async function getPlaySystemView(teamIds: string[], id: string): Promise<(PlaySystemView & { sessionId: string | null }) | null> {
  return db.playSystem.findFirst({ where: { id, teamId: { in: teamIds } }, select: { ...viewSelect, sessionId: true } });
}

export async function getPlaySystemFileKey(teamIds: string[], id: string): Promise<{ key: string; contentType: string } | null> {
  const row = await db.playSystem.findFirst({ where: { id, teamId: { in: teamIds } }, select: { fileKey: true, contentType: true } });
  return row ? { key: row.fileKey, contentType: row.contentType } : null;
}

export async function createPlaySystem(teamId: string, sessionId: string, input: { title: string; key: string; contentType: string }): Promise<{ id: string }> {
  return db.playSystem.create({ data: { teamId, sessionId, title: input.title, fileKey: input.key, contentType: input.contentType }, select: { id: true } });
}
