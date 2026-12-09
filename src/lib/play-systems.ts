import { z } from "zod";

// Systèmes de jeu (EF-64). Règles pures : pas d'accès base ici.
export const TITLE_MAX = 80;

const titleSchema = z.string().trim().min(1).max(TITLE_MAX);

export function validatePlaySystemTitle(raw: unknown): { ok: true; title: string } | { ok: false; error: string } {
  const text = typeof raw === "string" ? raw.trim() : "";
  if (text === "") return { ok: false, error: "Donne un titre à ton schéma." };
  const parsed = titleSchema.safeParse(text);
  if (!parsed.success) return { ok: false, error: `Le titre est trop long : ${TITLE_MAX} caractères au maximum.` };
  return { ok: true, title: parsed.data };
}
