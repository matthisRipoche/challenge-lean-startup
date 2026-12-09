import { Plus } from "lucide-react";
import Link from "next/link";

import { switchTeamAction } from "@/app/choisir-equipe/actions";
import { getChosenTeam, listMyTeams } from "@/lib/team";
import { cn } from "@/lib/utils";

// Pastille d'une équipe, partagée avec le filtre du calendrier.
export function teamPillClass(active: boolean): string {
  return cn(
    "flex min-h-11 items-center rounded-full px-4 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring",
    active ? "bg-primary text-primary-foreground" : "border border-border bg-card",
  );
}

// EF-05, EF-06 : dit quelle équipe est affichée, permet d'en changer et d'en ajouter une. Rien sans équipe.
export async function TeamSwitcher({ userId, fallback }: { userId: string; fallback?: React.ReactNode }) {
  const teams = await listMyTeams(userId);
  if (teams.length === 0) return fallback ?? null;
  const current = await getChosenTeam(teams);

  return (
    <form action={switchTeamAction} aria-label="Équipe affichée" className="flex flex-wrap gap-2">
      {teams.map((team) => (
        <button key={team.id} type="submit" name="teamId" value={team.id} aria-pressed={team.id === current?.id} className={teamPillClass(team.id === current?.id)}>
          {team.name}
        </button>
      ))}
      <Link href="/equipe/ajouter" aria-label="Ajouter une équipe" className={cn(teamPillClass(false), "gap-1 border-dashed border-input text-link")}>
        <Plus aria-hidden className="size-4" />
        Équipe
      </Link>
    </form>
  );
}
