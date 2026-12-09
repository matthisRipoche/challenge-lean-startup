import { z } from "zod";

import { INVITATION_ALPHABET, INVITATION_CODE_LENGTH, normalizeInvitationCode } from "@/lib/invitation-code";
import { OTHER_SPORT_ID, getSportTemplate } from "@/lib/stat-templates";

const statName = z
  .string()
  .trim()
  .min(1, "Entre un nom.")
  .max(40, "Ce nom est trop long (40 caractères maximum).");

const statCode = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{2,4}$/, "Le code fait 2 à 4 lettres ou chiffres.");

export const createTeamSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Entre le nom de ton équipe.")
      .max(60, "Ce nom est trop long (60 caractères maximum)."),
    sport: z.string().refine((id) => id === OTHER_SPORT_ID || !!getSportTemplate(id), "Choisis un sport."),
    typeCodes: z.array(z.string()),
  })
  .superRefine((data, ctx) => {
    const allowed = getSportTemplate(data.sport)?.types.map((type) => type.code) ?? [];
    if (data.typeCodes.some((code) => !allowed.includes(code))) {
      ctx.addIssue({ code: "custom", path: ["typeCodes"], message: "Ce type ne fait pas partie du modèle." });
    }
  });

const codeRegex = new RegExp(`^[${INVITATION_ALPHABET}]{${INVITATION_CODE_LENGTH}}$`);

export const joinTeamSchema = z.object({
  code: z
    .string()
    .transform(normalizeInvitationCode)
    .refine((code) => codeRegex.test(code), "Ce code ne marche pas. Vérifie-le avec ton coach."),
});

export const statTypeCreateSchema = z.object({
  name: statName,
  code: statCode,
  mode: z.enum(["COUNTER", "SUCCESS"], "Choisis un mode."),
});

// Pas de mode : il ne change pas une fois le type créé (RG-08).
export const statTypeUpdateSchema = z.object({
  name: statName,
  code: statCode,
});
