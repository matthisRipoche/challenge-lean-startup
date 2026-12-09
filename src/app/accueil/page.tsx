import Link from "next/link";
import { ChevronRight, Lock, Megaphone } from "lucide-react";
import { Suspense } from "react";

import { signOutAction } from "@/app/(auth)/connexion/actions";
import { AppShell } from "@/components/app-shell";
import { AttendanceButtons } from "@/components/attendance-buttons";
import { DailyFeelingCard } from "@/components/daily-feeling-card";
import { SafetyNetCard } from "@/components/safety-net-card";
import { CallupCard } from "@/components/callup-ui";
import { countsLabel, sessionMeta } from "@/components/attendance-ui";
import { Button } from "@/components/ui/button";
import { CardSection } from "@/components/ui/card-section";
import { getAttendanceSummaries, getNextSession } from "@/lib/attendance-data";
import { getMyCallup, getNextMatch } from "@/lib/callups-data";
import { getAuthMode } from "@/lib/auth-mode";
import { getMyFeelings } from "@/lib/feeling-data";
import { sessionTitle } from "@/lib/feeling";
import { dayLabel, isSameDay, messageDateLabel } from "@/lib/format";
import { showSafetyNet } from "@/lib/safety-net";
import { requireAccess } from "@/lib/session";
import { getMyTeam, getRoster } from "@/lib/team";
import { getLatestMessage } from "@/lib/team-message-data";

import { CoachHome } from "./coach-home";

export default function AccueilPage() {
  return (
    <Suspense>
      <Accueil />
    </Suspense>
  );
}

async function Accueil() {
  const user = await requireAccess();
  const team = await getMyTeam(user.id);
  const isCoach = user.role === "COACH";
  const profileMode = getAuthMode() === "profil";

  if (isCoach && team) {
    return (
      <AppShell>
        <CoachHome teamId={team.id} firstName={user.name} effectifHref={profileMode ? "/equipe" : "/equipe/gestion"} />
        {!profileMode && (
          <form action={signOutAction} className="flex flex-col">
            <Button type="submit" variant="ghost" size="lg">
              Me déconnecter
            </Button>
          </form>
        )}
      </AppShell>
    );
  }
  const today = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" }).format(new Date());

  // Prototype : carte « Effectif de l'équipe » avec l'effectif en prénoms (aucune donnée mentale, EF-03).
  const roster = profileMode && team ? (await getRoster(team.id)).filter((m) => m.user.role === "PLAYER") : [];

  // EF-80 : le filet de sécurité, calculé sur les ressentis du joueur connecté.
  const showNet = !isCoach && showSafetyNet(await getMyFeelings(user.id));

  // EF-03 : la prochaine séance et les présences (donnée d'équipe, sans lien avec le ressenti).
  const nextSession = team ? await getNextSession(team.id, new Date()) : null;
  const nextSummary = nextSession && team ? (await getAttendanceSummaries(team.id, [nextSession.id])).get(nextSession.id) : undefined;
  const myAnswer = !isCoach && nextSummary ? nextSummary.rows.find((r) => r.playerId === user.id)?.status : undefined;

  // EF-20 / EF-22 : le prochain match. Le joueur ne reçoit que sa convocation, et rien tant qu'elle n'est pas publiée.
  const nextMatch = team ? await getNextMatch(team.id, new Date()) : null;
  const myCallup = !isCoach && nextMatch ? await getMyCallup(user.id, nextMatch.id) : null;

  // EF-63 : le dernier message du coach, en haut de l'accueil.
  const latestMessage = team ? await getLatestMessage(team.id) : null;

  // EF-13 : sans équipe, on propose de rejoindre (joueur) ou de créer (coach).
  const teamLink = team
    ? { href: "/equipe", title: "Effectif de l'équipe", text: team.name }
    : isCoach
      ? { href: "/equipe", title: "Crée ton équipe", text: "Choisis ton sport et invite tes joueurs." }
      : { href: "/equipe", title: "Rejoins une équipe", text: "Entre le code de ton coach pour voir tes stats." };

  return (
    <AppShell>
      <div className="flex flex-col gap-1">
        <h1>Salut {user.name}</h1>
        <p className="text-sm text-muted-foreground">
          {isCoach ? "Coach" : "Joueur"}
          {profileMode && <span className="first-letter:uppercase"> · {today}</span>}
        </p>
      </div>
      {!isCoach && showNet && <SafetyNetCard />}
      {latestMessage && (
        <Link href="/groupe" className="flex flex-col gap-1.5 rounded-[20px] bg-card p-4 text-card-foreground">
          <span className="flex items-center gap-2 text-xs leading-4 font-semibold tracking-[0.04em] text-muted-foreground uppercase">
            <Megaphone aria-hidden className="size-4" />
            Message du coach
          </span>
          <span className="text-[15px] leading-[22px] whitespace-pre-line">{latestMessage.body}</span>
          <span className="text-xs leading-4 text-muted-foreground">{messageDateLabel(latestMessage.createdAt)}</span>
        </Link>
      )}
      {!isCoach && <DailyFeelingCard userId={user.id} />}
      {nextSession && nextSummary && (
        <CardSection aria-label="Prochaine séance">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs leading-4 font-semibold tracking-[0.04em] text-muted-foreground uppercase">
              {isSameDay(nextSession.date, new Date()) ? "Ce soir" : "Prochaine séance"}
            </span>
          </div>
          <Link href={`/calendrier/${nextSession.id}`} className="flex min-h-11 items-center justify-between gap-3">
            <span className="flex flex-col gap-0.5">
              <span className="text-[17px] leading-[23px] font-semibold">{sessionTitle(nextSession)}</span>
              <span className="text-[13px] leading-[18px] text-muted-foreground">
                <span className="first-letter:uppercase">{isSameDay(nextSession.date, new Date()) ? "Aujourd'hui" : dayLabel(nextSession.date)}</span> · {sessionMeta(nextSession)}
              </span>
            </span>
            <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
          </Link>
          <p className="text-xs leading-4 text-muted-foreground">{countsLabel(nextSummary)}</p>
          <AttendanceButtons sessionId={nextSession.id} current={myAnswer && myAnswer !== "NO_ANSWER" ? myAnswer : null} />
        </CardSection>
      )}
      {myCallup && nextMatch && (
        <CallupCard callup={myCallup} matchLine={`${dayLabel(nextMatch.date)} · ${sessionMeta(nextMatch)}`} href={`/calendrier/${nextMatch.id}`} />
      )}
      {!isCoach && (
        <CardSection>
          <Link href="/reglages" className="flex min-h-11 items-center justify-between gap-3">
            <span className="flex items-center gap-3">
              <Lock aria-hidden className="size-5 text-primary" />
              <span className="flex flex-col">
                <span className="font-semibold">Ce que voit ton coach</span>
                <span className="text-sm text-muted-foreground">Tes réglages de partage</span>
              </span>
            </span>
            <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
          </Link>
        </CardSection>
      )}
      {profileMode ? (
        <CardSection>
          <span className="flex flex-col gap-1">
            <span className="font-semibold">Effectif de l&apos;équipe</span>
            <span className="text-sm text-muted-foreground">{team ? team.name : "Pas encore d'équipe."}</span>
            {roster.length > 0 && <span className="text-sm">{roster.map((m) => m.user.firstName).join(", ")}</span>}
          </span>
        </CardSection>
      ) : (
        <>
          {!team && <CardSection>
            <Link href={teamLink.href} className="flex min-h-11 items-center justify-between gap-3">
              <span className="flex flex-col">
                <span className="font-semibold">{teamLink.title}</span>
                <span className="text-sm text-muted-foreground">{teamLink.text}</span>
              </span>
              <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
            </Link>
          </CardSection>}
          <CardSection>
            <form action={signOutAction}>
              <Button type="submit" variant="outline" size="lg" className="w-full">
                Me déconnecter
              </Button>
            </form>
          </CardSection>
        </>
      )}
    </AppShell>
  );
}
