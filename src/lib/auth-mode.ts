// Mode d'accès et nom du cookie du profil. Fichier sans `server-only` : le proxy l'importe aussi.

export const PROFILE_COOKIE = "lucidd-profil";

// Prototype : sélecteur de profil (défaut). `better-auth` : vrais comptes, pour le pilote.
export function getAuthMode(): "profil" | "better-auth" {
  return process.env.AUTH_MODE === "better-auth" ? "better-auth" : "profil";
}
