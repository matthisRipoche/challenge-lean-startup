// Score d'un match : le nombre de l'équipe qui reçoit (« local ») et celui de l'équipe en déplacement (« visiteur »).
export const SCORE_MAX = 999;

type Scored = { home: boolean | null; scoreHome?: number | null; scoreAway?: number | null };

export function scoreLabel(session: Scored): string | null {
  return session.scoreHome == null || session.scoreAway == null ? null : `${session.scoreHome} – ${session.scoreAway}`;
}

// Le résultat vu de mon équipe : « local » si le match est à domicile, « visiteur » sinon.
export function matchResult(session: Scored): "Gagné" | "Perdu" | "Nul" | null {
  if (session.scoreHome == null || session.scoreAway == null || session.home === null) return null;
  const [mine, theirs] = session.home ? [session.scoreHome, session.scoreAway] : [session.scoreAway, session.scoreHome];
  return mine === theirs ? "Nul" : mine > theirs ? "Gagné" : "Perdu";
}

// Les deux champs du formulaire : remplis tous les deux (entiers de 0 à 999), ou vides tous les deux pour effacer.
export function parseScore(home: string, away: string): { scoreHome: number | null; scoreAway: number | null } | null {
  const [h, a] = [home.trim(), away.trim()];
  if (h === "" && a === "") return { scoreHome: null, scoreAway: null };
  const valid = (value: string) => /^\d{1,3}$/.test(value) && Number(value) <= SCORE_MAX;
  return valid(h) && valid(a) ? { scoreHome: Number(h), scoreAway: Number(a) } : null;
}
