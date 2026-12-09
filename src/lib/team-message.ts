// Message du coach au groupe (EF-63). Règles pures : pas d'accès base ici.

export const MESSAGE_MAX = 280;

export type MessageValidation = { ok: true; body: string } | { ok: false; error: string };
export type MessageFormState = { status: "ok" | "error"; message: string } | undefined;

// Texte non vide après trim, 280 caractères au plus.
export function validateMessage(body: unknown): MessageValidation {
  const text = typeof body === "string" ? body.trim() : "";
  if (text === "") return { ok: false, error: "Écris un message." };
  if (text.length > MESSAGE_MAX) return { ok: false, error: `Ton message est trop long (${MESSAGE_MAX} caractères au plus).` };
  return { ok: true, body: text };
}
