import "server-only";

import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { getAccessStatus } from "@/lib/access";
import { auth } from "@/lib/auth";
import { getAuthMode } from "@/lib/auth-mode";
import { db } from "@/lib/db";
import { getProfileUser } from "@/lib/profile";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: "PLAYER" | "COACH";
  birthDate: Date;
};

export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  // Prototype : le profil choisi dans le sélecteur. Better Auth reste disponible (AUTH_MODE=better-auth).
  if (getAuthMode() === "profil") return getProfileUser();
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const { id, name, email, role, birthDate } = session.user as typeof session.user & {
    role: SessionUser["role"];
    birthDate: Date;
  };
  return { id, name, email, role, birthDate: new Date(birthDate) };
});

export async function requireAccess(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect(getAuthMode() === "profil" ? "/profil" : "/connexion");
  const consent = await db.parentalConsent.findUnique({
    where: { userId: user.id },
    select: { grantedAt: true },
  });
  if (getAccessStatus(user, consent) === "accord-parental-requis") redirect("/accord-parental");
  return user;
}

export async function requireRole(role: SessionUser["role"]): Promise<SessionUser> {
  const user = await requireAccess();
  if (user.role !== role) redirect("/accueil");
  return user;
}
