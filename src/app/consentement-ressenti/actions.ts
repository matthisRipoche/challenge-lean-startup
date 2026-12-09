"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { FormState } from "@/lib/form-state";
import { grantMentalConsent, withdrawMentalConsent } from "@/lib/mental-consent";
import { requireRole } from "@/lib/session";

// Le joueur vient toujours de la session. La case n'est jamais précochée.
export async function grantConsentAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRole("PLAYER");
  if (formData.get("consent") !== "on") return { message: "Coche la case pour activer ton suivi." };
  await grantMentalConsent(user.id);
  revalidatePath("/", "layout");
  redirect("/ressenti");
}

export async function withdrawConsentAction(): Promise<void> {
  const user = await requireRole("PLAYER");
  await withdrawMentalConsent(user.id);
  revalidatePath("/", "layout");
  redirect("/reglages");
}
