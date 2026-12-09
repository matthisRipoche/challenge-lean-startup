// Tendance anonyme de l'équipe (EF-62, RG-15). Fonction pure.
// Le retour ne contient aucun identifiant de joueur. L'appelant ne doit lui passer que les ressentis
// de joueurs qui partagent leur humeur avec le coach : sinon la moyenne permettrait de déduire
// l'humeur d'un joueur qui ne partage pas (voir src/lib/team-health.ts).

export const TEAM_MOOD_MIN_PLAYERS = 5;
const WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

export function teamMood(
  feelings: readonly { playerId: string; createdAt: Date; mood: number }[],
  now: Date,
): { average: number; players: number } | null {
  const since = now.getTime() - WINDOW_MS;
  // Un point par joueur : son dernier ressenti des 7 derniers jours.
  const latest = new Map<string, { at: number; mood: number }>();
  for (const f of feelings) {
    const at = f.createdAt.getTime();
    if (at < since) continue;
    const current = latest.get(f.playerId);
    if (!current || at > current.at) latest.set(f.playerId, { at, mood: f.mood });
  }
  if (latest.size < TEAM_MOOD_MIN_PLAYERS) return null;
  let sum = 0;
  for (const { mood } of latest.values()) sum += mood;
  return { average: Math.round((sum / latest.size) * 10) / 10, players: latest.size };
}
