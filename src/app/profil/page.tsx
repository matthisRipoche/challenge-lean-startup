import { ChevronRight, ClipboardList } from "lucide-react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { AuthShell } from "@/components/auth-shell";
import { getAuthMode } from "@/lib/auth-mode";
import { DEMO_TEAM_NAME } from "@/lib/demo-data";
import { listProfiles } from "@/lib/profile";

import { chooseProfileAction } from "./actions";

export default function ProfilPage() {
  return (
    <AuthShell>
      <div className="flex flex-col gap-1">
        <h1>
          Qui es-<span className="accent">tu</span> ?
        </h1>
        <p className="text-[13px] leading-[19px] text-muted-foreground">Prototype : une équipe fictive, aucune vraie donnée.</p>
      </div>
      <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Chargement des profils…</p>}>
        <Profiles />
      </Suspense>
      <p className="mt-auto text-center text-xs text-muted-foreground">Tu peux changer de profil à tout moment avec la pastille en haut à droite.</p>
    </AuthShell>
  );
}

async function Profiles() {
  await connection();
  // La production n'a que de vrais comptes : cette page de démo n'y existe pas.
  if (getAuthMode() !== "profil") notFound();
  const profiles = await listProfiles();
  const coach = profiles.find((profile) => profile.role === "COACH");
  const players = profiles.filter((profile) => profile.role === "PLAYER");

  if (profiles.length === 0) {
    return <p className="text-sm text-muted-foreground">Aucun profil de démo. Lance le seed pour les créer.</p>;
  }

  return (
    <form action={chooseProfileAction} className="flex flex-col gap-7">
      {coach && (
        <button
          type="submit"
          name="id"
          value={coach.id}
          className="flex min-h-[72px] items-center gap-3.5 rounded-[18px] bg-[#171717] px-4 py-3.5 text-left text-white outline-none focus-visible:ring-3 focus-visible:ring-ring"
        >
          <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
            <ClipboardList className="size-[22px]" />
          </span>
          <span className="flex grow flex-col">
            <span className="text-[17px] leading-6 font-semibold">Je suis le coach</span>
            <span className="text-[13px] leading-[18px] opacity-85">
              {coach.firstName} · {DEMO_TEAM_NAME}
            </span>
          </span>
          <ChevronRight aria-hidden className="size-5 shrink-0" />
        </button>
      )}
      <div className="flex flex-col gap-3">
        <p className="text-[13px] leading-[18px] font-semibold tracking-[0.04em] text-muted-foreground uppercase">Je suis joueur ou joueuse</p>
        <div className="grid grid-cols-3 gap-2.5">
          {players.map((player) => (
            <button
              key={player.id}
              type="submit"
              name="id"
              value={player.id}
              className="flex h-14 min-w-0 items-center gap-2 rounded-[14px] bg-card px-2 text-left text-card-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring"
            >
              <span
                aria-hidden
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-[13px] font-bold text-secondary-foreground"
              >
                {player.firstName.charAt(0)}
              </span>
              <span className="truncate text-[13px] leading-[18px] font-medium">{player.firstName}</span>
            </button>
          ))}
        </div>
      </div>
    </form>
  );
}
