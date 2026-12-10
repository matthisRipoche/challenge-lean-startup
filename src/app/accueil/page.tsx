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
import { getMyTeam } from "@/lib/team";
import { getLatestMessage } from "@/lib/team-message-data";

import { CoachHome } from "./coach-home";
import { PlayerTiles } from "./player-tiles";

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

  // EF-80 : le filet de sécurité, calculé sur les ressentis du joueur connecté.
  const showNet = !isCoach && showSafetyNet(await getMyFeelings(user.id));

  // EF-03 : la prochaine séance et les présences (donnée d'équipe, sans lien avec le ressenti).
  const nextSession = team ? await getNextSession(team.id, new Date()) : null;
  const nextSummary = nextSession && team ? (await getAttendanceSummaries(team.id, [nextSession.id])).get(nextSession.id) : undefined;
  const myAnswer = nextSummary ? nextSummary.rows.find((r) => r.playerId === user.id)?.status : undefined;

  // EF-20 / EF-22 : le prochain match. Le joueur ne reçoit que sa convocation, et rien tant qu'elle n'est pas publiée.
  const nextMatch = team ? await getNextMatch(team.id, new Date()) : null;
  const myCallup = !isCoach && nextMatch ? await getMyCallup(user.id, nextMatch.id) : null;

  // EF-63 : le dernier message du coach, en haut de l'accueil.
  const latestMessage = team ? await getLatestMessage(team.id) : null;

  return (
    <AppShell>
      <div className="flex flex-col gap-0.5">
        <p className="text-[15px] text-muted-foreground">
          Salut <b className="text-foreground">{user.name}</b>
        </p>
        <h1>
          {isCoach ? (
            <>
              Crée ton <span className="accent">équipe</span>
            </>
          ) : (
            <>
              Ta <span className="accent">forme</span> en un coup d&apos;œil
            </>
          )}
        </h1>
      </div>
      {showNet && <SafetyNetCard />}
      {!isCoach && <DailyFeelingCard userId={user.id} />}
      {!isCoach && <PlayerTiles userId={user.id} />}
      {!team && (
        <CardSection>
          <Link href="/equipe" className="flex min-h-11 items-center justify-between gap-3">
            <span className="flex flex-col">
              <span className="font-semibold">{isCoach ? "Crée ton équipe" : "Rejoins une équipe"}</span>
              <span className="text-sm text-muted-foreground">{isCoach ? "Choisis ton sport et invite tes joueurs." : "Entre le code de ton coach pour voir tes stats."}</span>
            </span>
            <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
          </Link>
        </CardSection>
      )}
      {nextSession && nextSummary && (
        <CardSection aria-label="Prochaine séance">
          <div className="flex items-center justify-between gap-3">
            <span className="shrink-0 rounded-full bg-background px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
              {isSameDay(nextSession.date, new Date()) ? "Aujourd'hui" : "Prochaine séance"}
            </span>
            <span className="text-right text-xs text-muted-foreground">{countsLabel(nextSummary)}</span>
          </div>
          <Link href={`/calendrier/${nextSession.id}`} className="flex min-h-11 items-center justify-between gap-3">
            <span className="flex flex-col gap-0.5">
              <span className="text-[17px] leading-[23px] font-semibold">{sessionTitle(nextSession)}</span>
              <span className="text-[13px] leading-[18px] text-muted-foreground first-letter:uppercase">
                {dayLabel(nextSession.date)} · {sessionMeta(nextSession)}
              </span>
            </span>
            <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
          </Link>
          <AttendanceButtons sessionId={nextSession.id} current={myAnswer && myAnswer !== "NO_ANSWER" ? myAnswer : null} />
        </CardSection>
      )}
      {myCallup && nextMatch && (
        <CallupCard callup={myCallup} matchLine={`${dayLabel(nextMatch.date)} · ${sessionMeta(nextMatch)}`} href={`/calendrier/${nextMatch.id}`} />
      )}
      {latestMessage && (
        <Link href={isCoach ? "/groupe" : "/equipe"} className="flex flex-col gap-2 rounded-2xl bg-foreground p-4 text-background">
          <span className="flex items-center justify-between gap-2 text-sm font-semibold">
            <span className="flex items-center gap-2">
              <span aria-hidden className="flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Megaphone className="size-4" />
              </span>
              Message du coach
            </span>
            <span className="text-xs font-normal opacity-70">{messageDateLabel(latestMessage.createdAt)}</span>
          </span>
          <span className="text-[15px] leading-[22px] whitespace-pre-line">{latestMessage.body}</span>
          {!isCoach && <span className="text-[13px] font-semibold text-secondary">Voir l&apos;équipe →</span>}
        </Link>
      )}
      {!isCoach && (
        <Link href="/reglages" className="flex min-h-14 items-center gap-3 rounded-2xl border-[1.5px] border-primary/25 bg-card px-4">
          <Lock aria-hidden className="size-5 shrink-0 text-primary" />
          <span className="grow text-[15px] font-semibold">Ce que voit ton coach</span>
          <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
        </Link>
      )}
    </AppShell>
  );
}
