// Âge calculé par comparaison année, mois, jour (RG-10). Jamais fourni par le client.
export function computeAge(birthDate: Date, now: Date = new Date()): number {
  let age = now.getUTCFullYear() - birthDate.getUTCFullYear();
  const monthDiff = now.getUTCMonth() - birthDate.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < birthDate.getUTCDate())) age -= 1;
  return age;
}

// RG-10 : en dessous de cet âge, un parent doit donner son accord.
export const PARENTAL_CONSENT_AGE = 15;

export function needsParentalConsent(birthDate: Date, now?: Date): boolean {
  return computeAge(birthDate, now) < PARENTAL_CONSENT_AGE;
}
