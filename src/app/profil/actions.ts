"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { PROFILE_COOKIE } from "@/lib/auth-mode";
import { listProfiles } from "@/lib/profile";

const idSchema = z.string().min(1).max(64);

// EF-01 : mémorise le profil choisi (id du User) jusqu'au prochain changement.
// Un id inconnu ou qui n'est pas un compte de démo n'écrit rien.
export async function chooseProfileAction(formData: FormData): Promise<void> {
  const parsed = idSchema.safeParse(formData.get("id"));
  if (!parsed.success) return;
  const profiles = await listProfiles();
  if (!profiles.some((profile) => profile.id === parsed.data)) return;

  (await cookies()).set(PROFILE_COOKIE, parsed.data, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
  });
  redirect("/accueil");
}
