import "server-only";

import { db } from "@/lib/db";
import { getMyTeam } from "@/lib/team";

// Partage avec le coach, catégorie par catégorie (EF-54, EF-55, RG-11). Rien n'est partagé par défaut.
export const SHARING_CATEGORIES = ["globalMood", "detail", "comments", "cycle"] as const;
export type SharingCategory = (typeof SHARING_CATEGORIES)[number];
export type SharingState = Record<SharingCategory, boolean>;

export const NOTHING_SHARED: SharingState = { globalMood: false, detail: false, comments: false, cycle: false };

export function isSharingCategory(value: unknown): value is SharingCategory {
  return typeof value === "string" && (SHARING_CATEGORIES as readonly string[]).includes(value);
}

// Choix pour l'équipe donnée, sinon pour l'équipe courante. Sans équipe ou sans ligne, tout est à false.
export async function getSharing(userId: string, teamId?: string): Promise<SharingState> {
  const id = teamId ?? (await getMyTeam(userId))?.id;
  if (!id) return { ...NOTHING_SHARED };
  const row = await db.sharingChoice.findUnique({
    where: { userId_teamId: { userId, teamId: id } },
    select: { globalMood: true, detail: true, comments: true, cycle: true },
  });
  return row ? { globalMood: row.globalMood, detail: row.detail, comments: row.comments, cycle: row.cycle } : { ...NOTHING_SHARED };
}

export const SHARING_LABELS: Record<SharingCategory, { name: string; description: string; shared: string }> = {
  globalMood: { name: "Humeur globale", description: "Un seul visage qui résume ton ressenti", shared: "Ton humeur du jour" },
  detail: { name: "Détail du ressenti", description: "Fatigue, douleur, stress, motivation, sommeil", shared: "Les 5 critères" },
  comments: { name: "Mes commentaires", description: "Tes mots écrits et tes notes vocales", shared: "Tes mots et notes vocales" },
  cycle: { name: "Cycle", description: "La phase que tu indiques, si tu suis ton cycle", shared: "La phase indiquée" },
};

// « Privé » (null) ou la liste de ce que voit le coach, pour le rappel sous le formulaire.
export function sharingSummary(state: SharingState): string | null {
  const shared = SHARING_CATEGORIES.filter((category) => state[category]);
  if (shared.length === 0) return null;
  return `Ton coach voit : ${shared.map((category) => SHARING_LABELS[category].name.toLowerCase()).join(", ")}`;
}
