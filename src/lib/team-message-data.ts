import "server-only";

import { db } from "@/lib/db";

export type TeamMessageView = { id: string; body: string; createdAt: Date; authorName: string };

const select = { id: true, body: true, createdAt: true, author: { select: { firstName: true } } } as const;

function toView(m: { id: string; body: string; createdAt: Date; author: { firstName: string } }): TeamMessageView {
  return { id: m.id, body: m.body, createdAt: m.createdAt, authorName: m.author.firstName };
}

// Toujours filtré par équipe : un message d'une autre équipe n'est jamais renvoyé.
export async function getLatestMessage(teamId: string): Promise<TeamMessageView | null> {
  const m = await db.teamMessage.findFirst({ where: { teamId }, orderBy: { createdAt: "desc" }, select });
  return m ? toView(m) : null;
}

export async function getRecentMessages(teamId: string, take = 10): Promise<TeamMessageView[]> {
  const rows = await db.teamMessage.findMany({ where: { teamId }, orderBy: { createdAt: "desc" }, take, select });
  return rows.map(toView);
}

export async function createMessage(teamId: string, authorId: string, body: string): Promise<void> {
  await db.teamMessage.create({ data: { teamId, authorId, body } });
}
