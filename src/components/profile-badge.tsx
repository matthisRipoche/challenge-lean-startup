import Link from "next/link";

import { getAuthMode } from "@/lib/auth-mode";
import { getSessionUser } from "@/lib/session";

// Pastille « Changer de profil » (EF-01) : l'initiale du profil actif, un tap ramène au sélecteur.
// Violette pour le coach, vert lime pour un joueur. Absente en mode Better Auth.
export async function ProfileBadge() {
  if (getAuthMode() !== "profil") return null;
  const user = await getSessionUser();
  if (!user) return null;
  return (
    <Link
      href="/profil"
      aria-label="Changer de profil"
      className={`flex size-11 items-center justify-center rounded-full text-[15px] font-bold ${
        user.role === "COACH" ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"
      }`}
    >
      {user.name.charAt(0)}
    </Link>
  );
}
