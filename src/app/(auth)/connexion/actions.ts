"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { auth } from "@/lib/auth";
import { signInSchema } from "@/lib/auth-schemas";
import type { FormState } from "@/lib/form-state";

export async function signInAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = { email: formData.get("email"), password: formData.get("password") };
  const values = { email: String(raw.email ?? "") };

  const parsed = signInSchema.safeParse(raw);
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors, values };
  }

  try {
    await auth.api.signInEmail({ body: parsed.data });
  } catch (error) {
    // Même message pour un e-mail inconnu et un mauvais mot de passe (EF-04).
    if (error instanceof APIError) {
      return { message: "E-mail ou mot de passe incorrect.", values };
    }
    throw error;
  }

  redirect("/accueil");
}

export async function signOutAction(): Promise<void> {
  await auth.api.signOut({ headers: await headers() });
  redirect("/connexion");
}
