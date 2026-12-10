"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { needsParentalConsent } from "@/lib/age";
import { accordParentalSchema } from "@/lib/auth-schemas";
import { db } from "@/lib/db";
import type { FormState } from "@/lib/form-state";
import { ACCORD_PARENTAL_VERSION } from "@/lib/legal";
import { getSessionUser } from "@/lib/session";

export async function saveAccordParentalAction(_prev: FormState, formData: FormData): Promise<FormState> {
  // Session et âge relus côté serveur : rien n'est pris dans le formulaire.
  const user = await getSessionUser();
  if (!user) redirect("/connexion");
  if (!needsParentalConsent(user.birthDate)) redirect("/accueil");

  const raw = { parentEmail: formData.get("parentEmail"), consent: formData.get("consent") === "on" };
  const values = { parentEmail: String(raw.parentEmail ?? "") };

  const parsed = accordParentalSchema(user.email).safeParse(raw);
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors, values };
  }

  const data = {
    parentEmail: parsed.data.parentEmail,
    grantedAt: new Date(),
    textVersion: ACCORD_PARENTAL_VERSION,
  };
  await db.parentalConsent.upsert({
    where: { userId: user.id },
    create: { userId: user.id, ...data },
    update: data,
  });

  redirect("/accueil");
}
