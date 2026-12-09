import Link from "next/link";

import { getSessionUser } from "@/lib/session";

// Pastille du profil : l'initiale de la personne connectée, un tap ouvre son profil (équipes, changement).
// Violette pour le coach, vert lime pour un joueur.
export async function ProfileBadge() {
  const user = await getSessionUser();
  if (!user) return null;
  return (
    <Link
      href="/compte"
      aria-label="Mon profil"
      className={`flex size-11 items-center justify-center rounded-full text-[15px] font-bold ${
        user.role === "COACH" ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"
      }`}
    >
      {user.name.charAt(0)}
    </Link>
  );
}
