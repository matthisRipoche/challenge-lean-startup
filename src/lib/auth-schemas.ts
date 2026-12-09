import { z } from "zod";

const email = z.string().trim().toLowerCase().pipe(z.email("Entre une adresse e-mail valide."));

const birthDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Entre ta date de naissance.")
  // refuse une date inexistante (ex. 30 février), que Date décale au mois suivant
  .refine((value) => {
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, "Entre une date valide.")
  .transform((value) => new Date(`${value}T00:00:00Z`))
  .refine((date) => date.getTime() <= Date.now(), "Ta date de naissance ne peut pas être dans le futur.")
  .refine((date) => date.getUTCFullYear() >= 1900, "Entre une date de naissance valide.");

export const signUpSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, "Entre ton prénom.")
    .max(50, "Ton prénom est trop long (50 caractères maximum)."),
  lastName: z
    .string()
    .trim()
    .min(1, "Entre ton nom.")
    .max(50, "Ton nom est trop long (50 caractères maximum)."),
  email,
  password: z
    .string()
    .min(8, "Ton mot de passe doit faire au moins 8 caractères.")
    .max(128, "Ton mot de passe est trop long (128 caractères maximum)."),
  birthDate,
  role: z.enum(["PLAYER", "COACH"], "Choisis ton rôle."),
  cgu: z.literal(true, "Accepte les CGU pour créer ton compte."),
});

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Entre ton mot de passe."),
});

export function accordParentalSchema(accountEmail: string) {
  const own = accountEmail.trim().toLowerCase();
  return z.object({
    parentEmail: email.refine((value) => value !== own, "Entre l'e-mail d'un parent, pas le tien."),
    consent: z.literal(true, "Le parent doit donner son accord."),
  });
}

export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
