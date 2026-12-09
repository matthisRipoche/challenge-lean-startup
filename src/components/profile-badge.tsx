import Link from "next/link";

import { Avatar } from "@/components/avatar";
import { getSessionUser } from "@/lib/session";

// Pastille du profil : l'initiale de la personne connectée, un tap ouvre son profil (équipes, changement).
// Violette pour le coach, vert lime pour un joueur.
export async function ProfileBadge() {
  const user = await getSessionUser();
  if (!user) return null;
  return (
    <Link href="/compte" aria-label="Mon profil" className="rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring">
      <Avatar
        userId={user.id}
        name={user.name}
        className={`size-11 text-[15px] ${user.role === "COACH" ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}
      />
    </Link>
  );
}
