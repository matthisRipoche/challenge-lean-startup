// Règles pures sur les types de stats (EF-21, EF-22).

// `types` : les types actifs d'une équipe. Renvoie les positions à écrire ([] si sans effet).
export function moveStatType<T extends { id: string; position: number }>(
  types: T[],
  id: string,
  direction: "up" | "down",
): { id: string; position: number }[] {
  const sorted = [...types].sort((a, b) => a.position - b.position);
  const index = sorted.findIndex((type) => type.id === id);
  if (index === -1) return [];
  const otherIndex = direction === "up" ? index - 1 : index + 1;
  if (otherIndex < 0 || otherIndex >= sorted.length) return [];
  const [current, other] = [sorted[index], sorted[otherIndex]];
  return [
    { id: current.id, position: otherIndex },
    { id: other.id, position: index },
  ];
}

// Nom déjà pris dans l'équipe, sans tenir compte de la casse ni des espaces autour.
export function isNameTaken(existingNames: string[], name: string, exceptName?: string): boolean {
  const norm = (value: string) => value.trim().toLowerCase();
  const target = norm(name);
  const except = exceptName === undefined ? null : norm(exceptName);
  return existingNames.some((existing) => norm(existing) === target && norm(existing) !== except);
}
