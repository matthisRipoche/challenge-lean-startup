import Link from "next/link";

import { getSessionUser } from "@/lib/session";
import { getChosenTeam, listMyTeams } from "@/lib/team";

// EF-05, EF-06 : dit quelle équipe est affichée, à côté du profil. On en change dans « Mon profil ».
export async function TeamName() {
  const user = await getSessionUser();
  if (!user) return null;
  const team = await getChosenTeam(await listMyTeams(user.id));
  if (!team) return null;
  return (
    <Link href="/compte" aria-label={`Équipe affichée : ${team.name}`} className="flex min-h-11 min-w-0 items-center text-sm font-semibold">
      <span className="truncate">{team.name}</span>
    </Link>
  );
}
