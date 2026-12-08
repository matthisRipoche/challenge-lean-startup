import "server-only";

import { db } from "@/lib/db";

export type DbHealth = { ok: true; teamCount: number } | { ok: false; error: string };

export async function checkDatabase(): Promise<DbHealth> {
  try {
    const teamCount = await db.team.count();
    return { ok: true, teamCount };
  } catch (error) {
    // Message générique : jamais d'URL de connexion ni de détail technique dans la réponse.
    console.error("Base injoignable", error);
    return { ok: false, error: "La base de données ne répond pas." };
  }
}
