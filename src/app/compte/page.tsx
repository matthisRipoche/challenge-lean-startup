import Link from "next/link";
import { ChevronRight, Download, History, LifeBuoy, Lightbulb, LogOut, Plus, Trash2, UserRound, type LucideIcon } from "lucide-react";
import { connection } from "next/server";
import { Suspense } from "react";

import { signOutAction } from "@/app/(auth)/connexion/actions";
import { AppShell } from "@/components/app-shell";
import { Avatar } from "@/components/avatar";
import { TeamPicker } from "@/components/team-picker";
import { buttonVariants } from "@/components/ui/button";
import { CardSection } from "@/components/ui/card-section";
import { getAuthMode } from "@/lib/auth-mode";
import { db } from "@/lib/db";
import { pluralize } from "@/lib/format";
import { getPhotoKey } from "@/lib/photo-data";
import { requireAccess } from "@/lib/session";
import { getSharing, SHARING_CATEGORIES, SHARING_LABELS } from "@/lib/sharing";
import { getChosenTeam, listMyTeams } from "@/lib/team";

import { PhotoForm } from "./photo-form";

export default function ComptePage() {
  return (
    <Suspense>
      <Compte />
    </Suspense>
  );
}

// Le profil de la personne connectée : ses équipes, et celle qu'elle affiche.
async function Compte() {
  await connection();
  const user = await requireAccess();
  const teams = await listMyTeams(user.id);
  const current = await getChosenTeam(teams);
  const isCoach = user.role === "COACH";

  return (
    <AppShell back={{ href: "/accueil", label: "Accueil" }}>
      <div className="flex items-center gap-3.5">
        <Avatar
          userId={user.id}
          name={user.name}
          className={`size-16 text-2xl ${isCoach ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}
        />
        <div className="flex flex-col">
          <h1>{user.name}</h1>
          <p className="text-sm text-muted-foreground">
            {isCoach ? "Coach" : "Joueur ou joueuse"}
            {current && ` · ${current.name}`}
          </p>
        </div>
      </div>

      <PhotoForm hasPhoto={(await getPhotoKey(user.id)) !== null} />

      {!isCoach && current && <WhoSeesWhat userId={user.id} teamId={current.id} />}
      {isCoach && current && <CoachTeamCard teamId={current.id} />}

      <section aria-labelledby="equipes" className="flex flex-col gap-2.5">
        <h2 id="equipes" className="text-base font-semibold">
          Mes équipes
        </h2>
        {teams.length === 0 ? (
          <p className="text-sm text-muted-foreground">Pas encore d&apos;équipe.</p>
        ) : (
          <TeamPicker teams={teams} currentId={current?.id} />
        )}
        <Link href="/equipe/ajouter" className={buttonVariants({ variant: "outline", size: "lg", className: "border-input" })}>
          <Plus aria-hidden />
          {isCoach ? "Créer une équipe" : "Rejoindre une équipe"}
        </Link>
      </section>

      <section aria-labelledby="compte" className="flex flex-col gap-2">
        <h2 id="compte" className="text-xs leading-4 font-semibold tracking-[0.05em] text-muted-foreground uppercase">
          Compte
        </h2>
        <CardSection className="gap-0 divide-y divide-border py-1">
          {!isCoach && <AccountRow href="/ressenti/historique" icon={History} label="Mon historique de ressenti" />}
          {isCoach && <AccountRow href="/conseils" icon={Lightbulb} label="Conseils" />}
          <AccountRow href="/ressources" icon={LifeBuoy} label="Si ça ne va pas" />
          {/* Un vrai fichier à télécharger : un lien simple, pas la navigation de l'appli. */}
          <a href="/compte/export" download className={rowClass}>
            <RowIcon icon={Download} />
            <span className="grow">Télécharger mes données</span>
          </a>
          {getAuthMode() === "profil" ? (
            <AccountRow href="/profil" icon={UserRound} label="Changer de profil" />
          ) : (
            <form action={signOutAction}>
              <button type="submit" className={rowClass}>
                <RowIcon icon={LogOut} />
                Me déconnecter
              </button>
            </form>
          )}
          <Link href="/compte/supprimer" className={`${rowClass} text-[#a3123f]`}>
            <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#ffe3ec]">
              <Trash2 className="size-5" />
            </span>
            <span className="grow">Supprimer mon compte</span>
            <ChevronRight aria-hidden className="size-5 shrink-0" />
          </Link>
        </CardSection>
      </section>

      <p className="text-center text-xs text-muted-foreground">
        Un coup dur ? <b>3114</b>, gratuit, 24 h/24.
      </p>
    </AppShell>
  );
}

const rowClass = "flex min-h-14 w-full cursor-pointer items-center gap-3 text-left text-[15px] font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring";

function RowIcon({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
      <Icon className="size-5" />
    </span>
  );
}

function AccountRow({ href, icon, label }: { href: string; icon: LucideIcon; label: string }) {
  return (
    <Link href={href} className={rowClass}>
      <RowIcon icon={icon} />
      <span className="grow">{label}</span>
      <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
    </Link>
  );
}

// Le code à donner aux joueurs, et le rappel de ce que le coach peut voir. `teamId` : une équipe dont le coach est membre.
async function CoachTeamCard({ teamId }: { teamId: string }) {
  const team = await db.team.findUnique({
    where: { id: teamId },
    select: { name: true, invitationCode: true, _count: { select: { members: { where: { user: { role: "PLAYER" } } } } } },
  });
  if (!team) return null;
  return (
    <>
      <CardSection aria-label="Mon équipe">
        <div className="flex items-center justify-between gap-3">
          <span className="font-bold">
            {team.name} · {pluralize(team._count.members, "joueur")}
          </span>
          <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">Code {team.invitationCode}</span>
        </div>
        <p className="text-[13px] text-muted-foreground">Donne ce code à tes joueurs pour qu&apos;ils rejoignent l&apos;équipe.</p>
      </CardSection>
      <CardSection className="border-l-4 border-primary">
        <p className="font-bold">Ce que tu vois de tes joueurs</p>
        <p className="text-[13px] text-muted-foreground">Uniquement ce que chacun choisit de partager. Sans son accord, rien.</p>
      </CardSection>
    </>
  );
}

// EF-55 : l'état du partage avec le coach de l'équipe affichée, d'un coup d'œil.
async function WhoSeesWhat({ userId, teamId }: { userId: string; teamId: string }) {
  const sharing = await getSharing(userId, teamId);
  return (
    <section aria-labelledby="partage" className="flex flex-col gap-2">
      <h2 id="partage" className="text-xs leading-4 font-semibold tracking-[0.05em] text-muted-foreground uppercase">
        Qui voit quoi
      </h2>
      <CardSection className="gap-0 divide-y divide-border py-1">
        {SHARING_CATEGORIES.map((category) => (
          <div key={category} className="flex min-h-12 items-center justify-between gap-3">
            <span className="text-sm">{SHARING_LABELS[category].name}</span>
            <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${sharing[category] ? "bg-[#f2ffd0] text-[#3d5200]" : "bg-muted text-muted-foreground"}`}>
              {sharing[category] ? "Coach" : "Privé"}
            </span>
          </div>
        ))}
      </CardSection>
      <Link href="/reglages" className={buttonVariants({ variant: "outline", size: "lg", className: "border-input bg-card" })}>
        Changer ce que voit mon coach
      </Link>
    </section>
  );
}
