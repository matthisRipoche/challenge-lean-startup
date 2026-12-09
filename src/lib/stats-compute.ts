// Calcul des stats (RG-01, RG-02). Fonctions pures : aucun accès base. Les stats décrivent des actions de jeu.

export type StatValue = { total: number } | { rate: number | null; attempts: number; successes: number };

// Compteur : nombre d'actions. Réussite : réussies ÷ (réussies + ratées), `rate: null` sans tentative (jamais 0 %).
export function computeStat(mode: "COUNTER" | "SUCCESS", actions: { result: "SUCCESS" | "FAILURE" | null }[]): StatValue {
  if (mode === "COUNTER") return { total: actions.length };
  const successes = actions.filter((a) => a.result === "SUCCESS").length;
  const attempts = successes + actions.filter((a) => a.result === "FAILURE").length;
  return { rate: attempts === 0 ? null : successes / attempts, attempts, successes };
}

// « 4 » (compteur), « 70 % (7/10) » (réussite), « Pas de tentative » (réussite sans tentative).
export function formatStat(value: StatValue): string {
  if ("total" in value) return String(value.total);
  if (value.rate === null) return "Pas de tentative";
  return `${Math.round(value.rate * 100)} % (${value.successes}/${value.attempts})`;
}

// Nombre servant au classement : le total, ou le taux. null = rien à classer.
export function rankValue(value: StatValue): number | null {
  return "total" in value ? value.total : value.rate;
}

export type Ranked<T> = T & { rank: number };

// Classement décroissant (EF-34). Les valeurs absentes sont écartées. Ex æquo : même rang, ordre d'origine conservé,
// le rang suivant saute (1, 1, 3).
export function rankPlayers<T extends { value: number | null }>(rows: T[]): Ranked<T>[] {
  const ranked = rows.filter((r): r is T & { value: number } => r.value !== null);
  const sorted = ranked.map((r, i) => ({ r, i })).sort((a, b) => b.r.value - a.r.value || a.i - b.i);
  const out: Ranked<T>[] = [];
  sorted.forEach(({ r }, index) => {
    const previous = out[index - 1];
    out.push({ ...r, rank: previous && previous.value === r.value ? previous.rank : index + 1 });
  });
  return out;
}

export type StatTypeInfo = { id: string; name: string; code: string; mode: "COUNTER" | "SUCCESS" };

// Une valeur par type (dans l'ordre des types), à partir des actions d'un joueur ou de l'équipe.
// Les actions d'un type absent de la liste (archivé) sont ignorées.
export function computeAll(
  types: StatTypeInfo[],
  actions: { statTypeId: string; result: "SUCCESS" | "FAILURE" | null }[],
): Record<string, StatValue> {
  return Object.fromEntries(types.map((t) => [t.id, computeStat(t.mode, actions.filter((a) => a.statTypeId === t.id))]));
}
