import { isMinor } from "@/lib/age";

export type AccessStatus = "ok" | "accord-parental-requis";

// RG-10 : un mineur n'a accès à rien tant que l'accord parental manque.
export function getAccessStatus(
  user: { birthDate: Date },
  consent: { grantedAt: Date } | null,
  now?: Date,
): AccessStatus {
  return isMinor(user.birthDate, now) && !consent ? "accord-parental-requis" : "ok";
}
