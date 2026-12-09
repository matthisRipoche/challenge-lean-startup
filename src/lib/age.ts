// Âge calculé par comparaison année, mois, jour (RG-10). Jamais fourni par le client.
export function computeAge(birthDate: Date, now: Date = new Date()): number {
  let age = now.getUTCFullYear() - birthDate.getUTCFullYear();
  const monthDiff = now.getUTCMonth() - birthDate.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < birthDate.getUTCDate())) age -= 1;
  return age;
}

export function isMinor(birthDate: Date, now?: Date): boolean {
  return computeAge(birthDate, now) < 18;
}
