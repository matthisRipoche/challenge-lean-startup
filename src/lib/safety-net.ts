// Filet de sécurité (EF-80, EF-81, RG-17). Pur : aucun accès base.
// Ne jamais importer ce module depuis une page ou un module du coach : le coach n'est pas prévenu.
import { globalMood, type FeelingValues } from "@/lib/feeling";

export const SAFETY_NET_MOODS = 3;
export const SAFETY_NET_MAX_MOOD = 2;

export const SAFETY_NET_COPY = {
  title: "Ces derniers jours, c'est moins facile.",
  body: "Parler aide. Des personnes sont là pour t'écouter, quand tu veux. Ton coach n'est pas prévenu.",
};

// lastMoods : humeurs du plus récent au plus ancien.
export function needsSafetyNet(lastMoods: number[]): boolean {
  if (lastMoods.length < SAFETY_NET_MOODS) return false;
  return lastMoods.slice(0, SAFETY_NET_MOODS).every((mood) => mood <= SAFETY_NET_MAX_MOOD);
}

export function lastMoods(feelings: readonly (FeelingValues & { createdAt: Date })[], count: number = SAFETY_NET_MOODS): number[] {
  return [...feelings]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, count)
    .map((feeling) => globalMood(feeling));
}

export function showSafetyNet(feelings: readonly (FeelingValues & { createdAt: Date })[]): boolean {
  return needsSafetyNet(lastMoods(feelings));
}
