// Accorde un nom au nombre, en français : 0 et 1 au singulier.
export function pluralize(count: number, singular: string, plural = `${singular}s`) {
  return `${count} ${count > 1 ? plural : singular}`;
}
