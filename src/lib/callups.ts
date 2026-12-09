// Convocations d'un match (EF-20, EF-21, EF-22, RG-22, RG-23). Règles pures : pas d'accès base ici.
// La justification d'un non-retenu est un texte du coach, lu par le joueur concerné seulement.

export const JUSTIFICATION_MAX = 200;

export type CallupEntry = { playerId: string; selected: boolean; justification?: string };

export type CallupsValidation = { ok: true } | { ok: false; error: string; playerIds: string[] };

// État renvoyé par la Server Action de publication (aucune donnée de ressenti).
export type CallupFormState = { status: "ok" | "error"; message: string; playerIds?: string[] } | undefined;

export const CALLUP_LABELS = { selected: "Convoqué", notSelected: "Non retenu" } as const;

// Tout joueur de l'effectif exactement une fois ; tout non-retenu a une justification non vide
// (après trim, 200 caractères au plus) ; au moins un joueur retenu.
export function validateCallups(entries: readonly CallupEntry[], rosterIds: readonly string[]): CallupsValidation {
  const roster = new Set(rosterIds);
  const seen = new Set<string>();
  const duplicated = new Set<string>();
  const unknown: string[] = [];
  for (const entry of entries) {
    if (!roster.has(entry.playerId)) unknown.push(entry.playerId);
    if (seen.has(entry.playerId)) duplicated.add(entry.playerId);
    seen.add(entry.playerId);
  }
  if (unknown.length > 0) return { ok: false, error: "Un joueur de la liste ne fait pas partie de l'équipe.", playerIds: unknown };
  if (duplicated.size > 0) return { ok: false, error: "Un joueur apparaît deux fois dans la liste.", playerIds: [...duplicated] };
  const missing = rosterIds.filter((id) => !seen.has(id));
  if (missing.length > 0) return { ok: false, error: "Il manque des joueurs dans la liste.", playerIds: missing };

  const withoutReason = entries.filter((e) => !e.selected && (e.justification ?? "").trim() === "").map((e) => e.playerId);
  if (withoutReason.length > 0) {
    return {
      ok: false,
      error: withoutReason.length === 1 ? "Il manque 1 justification." : `Il manque ${withoutReason.length} justifications.`,
      playerIds: withoutReason,
    };
  }
  const tooLong = entries.filter((e) => !e.selected && (e.justification ?? "").trim().length > JUSTIFICATION_MAX).map((e) => e.playerId);
  if (tooLong.length > 0) {
    return { ok: false, error: `Une justification dépasse ${JUSTIFICATION_MAX} caractères.`, playerIds: tooLong };
  }
  if (!entries.some((e) => e.selected)) return { ok: false, error: "Retiens au moins un joueur.", playerIds: [] };
  return { ok: true };
}
