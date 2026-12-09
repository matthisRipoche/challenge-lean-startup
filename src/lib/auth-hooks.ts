import { APIError } from "better-auth/api";

// Changer le rôle ou la date de naissance après coup contournerait l'accord parental (RG-10).
const PROTECTED_FIELDS = ["role", "birthDate", "cguAcceptedAt", "cguVersion"];

export function rejectProtectedFieldUpdate(data: Record<string, unknown>): void {
  if (PROTECTED_FIELDS.some((field) => field in data)) {
    throw new APIError("BAD_REQUEST", { message: "Ce champ n'est pas modifiable." });
  }
}
