"use server";

import { APIError } from "better-auth/api";
import { redirect } from "next/navigation";
import { z } from "zod";

import { signUpSchema } from "@/lib/auth-schemas";
import { auth } from "@/lib/auth";
import type { FormState } from "@/lib/form-state";
import { CGU_VERSION } from "@/lib/legal";

export async function signUpAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = {
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    email: formData.get("email"),
    password: formData.get("password"),
    birthDate: formData.get("birthDate"),
    role: formData.get("role"),
    cgu: formData.get("cgu") === "on",
  };
  const values = {
    firstName: String(raw.firstName ?? ""),
    lastName: String(raw.lastName ?? ""),
    email: String(raw.email ?? ""),
    birthDate: String(raw.birthDate ?? ""),
    role: String(raw.role ?? ""),
  };

  const parsed = signUpSchema.safeParse(raw);
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors, values };
  }
  const { firstName, lastName, email, password, birthDate, role } = parsed.data;

  try {
    await auth.api.signUpEmail({
      body: {
        name: firstName,
        lastName,
        email,
        password,
        role,
        birthDate,
        cguAcceptedAt: new Date(),
        cguVersion: CGU_VERSION,
      },
    });
  } catch (error) {
    // Message neutre : on ne révèle pas si l'e-mail a déjà un compte.
    if (error instanceof APIError) {
      return { message: "Impossible de créer ce compte avec ces informations.", values };
    }
    throw error;
  }

  // Le garde de /accueil envoie les moins de 15 ans vers l'accord parental.
  redirect("/accueil");
}
