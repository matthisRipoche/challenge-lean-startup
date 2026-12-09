import { Avatar } from "@/components/avatar";

type Member = { id: string; userId: string; user: { firstName: string; role: "PLAYER" | "COACH" } };

// L'effectif : le coach en pleine largeur sur fond sombre, puis les joueurs, deux cartes par ligne.
// Prénoms uniquement (aucune donnée mentale). `action` ajoute un contrôle dans la carte d'un joueur.
export function RosterGrid({ roster, action }: { roster: Member[]; action?: (member: Member) => React.ReactNode }) {
  const coaches = roster.filter((member) => member.user.role === "COACH");
  const players = roster.filter((member) => member.user.role === "PLAYER");

  return (
    <div className="flex flex-col gap-2.5">
      {coaches.map((coach) => (
        <div key={coach.id} className="flex min-h-[72px] items-center gap-3 rounded-[20px] bg-foreground p-4 text-background">
          <Avatar userId={coach.userId} name={coach.user.firstName} className="size-11 bg-secondary text-[15px] text-secondary-foreground" />
          <span className="flex min-w-0 flex-col">
            <span className="text-xs font-semibold tracking-[0.04em] text-secondary uppercase">Coach</span>
            <span className="truncate text-[17px] leading-6 font-semibold">{coach.user.firstName}</span>
          </span>
        </div>
      ))}
      <ul className="grid grid-cols-2 gap-2.5">
        {players.map((member) => (
          <li key={member.id} className="flex min-w-0 flex-col items-center gap-2 rounded-[18px] bg-card p-3.5 text-center">
            <Avatar userId={member.userId} name={member.user.firstName} className="size-11 bg-background text-[15px]" />
            <span className="w-full truncate text-[15px] leading-[21px] font-semibold">{member.user.firstName}</span>
            {action?.(member)}
          </li>
        ))}
      </ul>
    </div>
  );
}
