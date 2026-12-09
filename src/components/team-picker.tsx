import { Check, ChevronRight } from "lucide-react";

import { chooseTeamAction } from "@/app/choisir-equipe/actions";
import type { Team } from "@/generated/prisma/client";
import { sportLabel } from "@/lib/stat-templates";

export function TeamPicker({ teams, currentId }: { teams: Team[]; currentId?: string }) {
  return (
    <form action={chooseTeamAction} className="flex flex-col gap-2.5">
      {teams.map((team) => {
        const current = team.id === currentId;
        return (
          <button
            key={team.id}
            type="submit"
            name="teamId"
            value={team.id}
            aria-current={current ? "true" : undefined}
            className={`flex min-h-[64px] items-center gap-3 rounded-[18px] border-[1.5px] bg-card px-4 py-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring ${
              current ? "border-primary" : "border-transparent"
            }`}
          >
            <span className="flex grow flex-col">
              <span className="text-[17px] leading-6 font-semibold">{team.name}</span>
              <span className="text-[13px] leading-[18px] text-muted-foreground">
                {sportLabel(team.sport)}
                {current ? " · affichée" : ""}
              </span>
            </span>
            {current ? <Check aria-hidden className="size-5 shrink-0 text-primary" /> : <ChevronRight aria-hidden className="size-5 shrink-0" />}
          </button>
        );
      })}
    </form>
  );
}
