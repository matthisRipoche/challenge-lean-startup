"use server";

import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { deleteAccount } from "@/lib/account-data";
import { auth } from "@/lib/auth";
import { getAuthMode, PROFILE_COOKIE } from "@/lib/auth-mode";
import { getSessionUser } from "@/lib/session";

export type DeleteFormState = { message: string } | undefined;

// Chacun ne supprime que son propre compte : l'id vient de la session.
export async function deleteAccountAction(_prev: DeleteFormState, formData: FormData): Promise<DeleteFormState> {
  const user = await getSessionUser();
  const profileMode = getAuthMode() === "profil";
  if (!user) redirect(profileMode ? "/profil" : "/connexion");
  if (String(formData.get("confirmation") ?? "").trim().toUpperCase() !== "SUPPRIMER") {
    return { message: "Écris SUPPRIMER pour confirmer." };
  }

  await deleteAccount(user);
  if (profileMode) (await cookies()).delete(PROFILE_COOKIE);
  // La session est déjà effacée en base : ceci retire le cookie du navigateur.
  else await auth.api.signOut({ headers: await headers() }).catch(() => undefined);
  revalidatePath("/", "layout");
  redirect(profileMode ? "/profil" : "/connexion");
}
