import { APIError } from "better-auth/api";

// Changer le rôle ou la date de naissance après coup contournerait l'accord parental (RG-10).
// La photo (`image`) ne passe que par ses propres actions, qui vérifient le fichier.
const PROTECTED_FIELDS = ["role", "birthDate", "cguAcceptedAt", "cguVersion", "image"];

export function rejectProtectedFieldUpdate(data: Record<string, unknown>): void {
  if (PROTECTED_FIELDS.some((field) => data[field] !== undefined)) {
    throw new APIError("BAD_REQUEST", { message: "Ce champ n'est pas modifiable." });
  }
}
