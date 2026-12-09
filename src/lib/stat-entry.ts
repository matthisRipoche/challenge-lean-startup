// Saisie des stats par le coach (EF-30, EF-31, EF-57). Règles pures : pas d'accès base ici.
// Les types de stats décrivent des actions de jeu, jamais un état mental ou de santé.

export type TapResult = "SUCCESS" | "FAILURE" | null;
export type TapValidation = { ok: true } | { ok: false; error: string };

// Compteur : pas de résultat. Réussite : résultat obligatoire. Type archivé : refusé.
export function validateStatTap(type: { mode: "COUNTER" | "SUCCESS"; archived: boolean }, result: TapResult): TapValidation {
  if (type.archived) return { ok: false, error: "Ce type de stat est archivé." };
  if (type.mode === "COUNTER" && result !== null) return { ok: false, error: "Ce type se compte, il n'a pas de réussite ou de raté." };
  if (type.mode === "SUCCESS" && result === null) return { ok: false, error: "Choisis réussi ou raté." };
  return { ok: true };
}

export const REVIEW_COMMENT_MAX = 280;

export type ReviewValidation = { ok: true; rating: number; comment: string | null } | { ok: false; error: string };

// Ressenti d'après-match du coach : note de 1 à 5, commentaire facultatif de 280 caractères au plus.
export function validateReview(rating: unknown, comment: unknown): ReviewValidation {
  if (typeof rating !== "number" || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { ok: false, error: "Choisis un visage." };
  }
  const text = typeof comment === "string" ? comment.trim() : "";
  if (text.length > REVIEW_COMMENT_MAX) return { ok: false, error: `Ton mot est trop long (${REVIEW_COMMENT_MAX} caractères au plus).` };
  return { ok: true, rating, comment: text === "" ? null : text };
}

export type EntryResult = { ok: true } | { ok: false; error: string };
export type ReviewFormState = { status: "ok" | "error"; message: string } | undefined;
