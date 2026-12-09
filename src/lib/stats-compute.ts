// Calcul des stats (RG-01, RG-02). Fonctions pures : aucun accès base. Les stats décrivent des actions de jeu.

export type StatValue = { rate: number | null; attempts: number; successes: number };

// Chaque action est réussie ou ratée : réussies ÷ total, `rate: null` sans tentative (jamais 0 %).
export function computeStat(actions: { result: "SUCCESS" | "FAILURE" }[]): StatValue {
  const successes = actions.filter((a) => a.result === "SUCCESS").length;
  const attempts = actions.length;
  return { rate: attempts === 0 ? null : successes / attempts, attempts, successes };
}

// « 70 % (7/10) », ou « Pas de tentative ».
export function formatStat(value: StatValue): string {
  if (value.rate === null) return "Pas de tentative";
  return `${Math.round(value.rate * 100)} % (${value.successes}/${value.attempts})`;
}

// Nombre servant au classement : le taux. null = rien à classer.
export function rankValue(value: StatValue): number | null {
  return value.rate;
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

export type StatTypeInfo = { id: string; name: string; code: string };

// Une valeur par type (dans l'ordre des types), à partir des actions d'un joueur ou de l'équipe.
// Les actions d'un type absent de la liste (archivé) sont ignorées.
export function computeAll(
  types: StatTypeInfo[],
  actions: { statTypeId: string; result: "SUCCESS" | "FAILURE" }[],
): Record<string, StatValue> {
  return Object.fromEntries(types.map((t) => [t.id, computeStat(actions.filter((a) => a.statTypeId === t.id))]));
}
