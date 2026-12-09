import "server-only";

import { cookies } from "next/headers";

import { db } from "@/lib/db";
import { DEMO_TEAM_ID, isDemoEmail } from "@/lib/demo-data";
import { PROFILE_COOKIE } from "@/lib/auth-mode";
import type { SessionUser } from "@/lib/session";

export { getAuthMode, PROFILE_COOKIE } from "@/lib/auth-mode";
export { isDemoEmail };

export type Profile = { id: string; firstName: string; role: "PLAYER" | "COACH" };

// Profil mémorisé dans le cookie (id du User). Un compte qui n'est pas un compte de démo
// est toujours refusé : ce cookie ne peut jamais ouvrir un vrai compte (ENF-07).
export async function getProfileUser(): Promise<SessionUser | null> {
  const id = (await cookies()).get(PROFILE_COOKIE)?.value;
  if (!id) return null;
  const user = await db.user.findUnique({
    where: { id },
    select: { id: true, firstName: true, email: true, role: true, birthDate: true },
  });
  if (!user || !isDemoEmail(user.email)) return null;
  return { id: user.id, name: user.firstName, email: user.email, role: user.role, birthDate: user.birthDate };
}

// Le coach d'abord, puis les joueurs dans l'ordre du seed.
export async function listProfiles(): Promise<Profile[]> {
  const members = await db.teamMember.findMany({
    where: { teamId: DEMO_TEAM_ID },
    orderBy: { joinedAt: "asc" },
    select: { user: { select: { id: true, firstName: true, email: true, role: true } } },
  });
  const profiles = members.map((m) => m.user).filter((user) => isDemoEmail(user.email));
  return [...profiles.filter((u) => u.role === "COACH"), ...profiles.filter((u) => u.role === "PLAYER")].map(
    ({ id, firstName, role }) => ({ id, firstName, role }),
  );
}
