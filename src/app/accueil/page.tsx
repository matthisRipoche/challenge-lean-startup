import Link from "next/link";
import { ChevronRight, ClipboardList, HeartPulse, Lock, Megaphone, Presentation, Smile } from "lucide-react";
import { Suspense } from "react";

import { signOutAction } from "@/app/(auth)/connexion/actions";
import { AppShell } from "@/components/app-shell";
import { AttendanceButtons } from "@/components/attendance-buttons";
import { SafetyNetCard } from "@/components/safety-net-card";
import { TeamSwitcher } from "@/components/team-switcher";
import { CallupCard } from "@/components/callup-ui";
import { countsLabel, sessionMeta } from "@/components/attendance-ui";
import { Button } from "@/components/ui/button";
import { CardSection } from "@/components/ui/card-section";
import { getAttendanceSummaries, getNextSession } from "@/lib/attendance-data";
import { getMyCallup, getNextMatch } from "@/lib/callups-data";
import { getAuthMode } from "@/lib/auth-mode";
import { getMyFeelings, getMyTeamSessions } from "@/lib/feeling-data";
import { pickSessionForFeeling, sessionTitle, sessionWhen, slugFromMoment } from "@/lib/feeling";
import { dayLabel, isSameDay, messageDateLabel } from "@/lib/format";
import { showSafetyNet } from "@/lib/safety-net";
import { requireAccess } from "@/lib/session";
import { getMyTeam, getRoster } from "@/lib/team";
import { getLatestMessage } from "@/lib/team-message-data";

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
  const today = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" }).format(new Date());

  // Prototype : carte « Mon équipe » avec l'effectif en prénoms (aucune donnée mentale, EF-03).
  const roster = profileMode && team ? (await getRoster(team.id)).filter((m) => m.user.role === "PLAYER") : [];

  // EF-50 / EF-51 : la carte du ressenti, pour un joueur. Une carte par moment à faire.
  const feelingCards: { href: string; title: string; text: string }[] = [];
  let showNet = false;
  if (!isCoach) {
    const [sessions, feelings] = await Promise.all([getMyTeamSessions(user.id), getMyFeelings(user.id)]);
    const now = new Date();
    showNet = showSafetyNet(feelings);
    for (const moment of ["BEFORE", "AFTER"] as const) {
      const session = sessions.find((s) => s.id === pickSessionForFeeling(sessions, feelings, now, moment));
      if (!session) continue;
      feelingCards.push({
        href: `/ressenti/${session.id}/${slugFromMoment(moment)}`,
        title: moment === "BEFORE" ? "Comment tu te sens ?" : "Comment c'était ?",
        text: `${moment === "BEFORE" ? "Avant" : "Après"} : ${sessionTitle(session).toLowerCase()} · ${sessionWhen(session.date, now)} · 30 s`,
      });
    }
  }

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
    ? { href: isCoach ? "/equipe/gestion" : "/equipe", title: "Mon équipe", text: team.name }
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
      <TeamSwitcher userId={user.id} />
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
      {isCoach && team && !latestMessage && (
        <Link href="/groupe" className="flex items-center gap-3.5 rounded-[20px] bg-card p-4 text-card-foreground">
          <span aria-hidden className="flex size-[52px] shrink-0 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
            <Megaphone className="size-[30px]" />
          </span>
          <span className="flex grow flex-col gap-0.5">
            <span className="text-[17px] leading-[23px] font-semibold">Écrire au groupe</span>
            <span className="text-[13px] leading-[18px] text-muted-foreground">Un mot court pour toute l&apos;équipe</span>
          </span>
          <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
        </Link>
      )}
      {!isCoach &&
        (feelingCards.length > 0 ? (
          feelingCards.map((card) => (
            <Link key={card.href} href={card.href} className="flex items-center gap-3.5 rounded-[20px] bg-primary p-4 text-primary-foreground">
              <span aria-hidden className="flex size-[52px] shrink-0 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
                <Smile className="size-[30px]" />
              </span>
              <span className="flex grow flex-col gap-0.5">
                <span className="text-[17px] leading-[23px] font-semibold">{card.title}</span>
                <span className="text-[13px] leading-[18px] opacity-90 first-letter:uppercase">{card.text}</span>
              </span>
              <ChevronRight aria-hidden className="size-5 shrink-0" />
            </Link>
          ))
        ) : (
          <CardSection>
            <Link href="/ressenti/historique" className="flex min-h-11 items-center justify-between gap-3">
              <span className="flex flex-col">
                <span className="font-semibold">Ton ressenti</span>
                <span className="text-sm text-muted-foreground">Tout est noté. Ton historique t&apos;attend.</span>
              </span>
              <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
            </Link>
          </CardSection>
        ))}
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
          {!isCoach && <p className="text-xs leading-4 text-muted-foreground">{countsLabel(nextSummary)}</p>}
          {isCoach ? (
            <dl className="grid grid-cols-3 gap-2 text-center">
              {[
                { n: nextSummary.present, l: nextSummary.present > 1 ? "présents" : "présent" },
                { n: nextSummary.absent, l: nextSummary.absent > 1 ? "absents" : "absent" },
                { n: nextSummary.noAnswer, l: "sans réponse" },
              ].map(({ n, l }) => (
                <div key={l} className="flex flex-col rounded-[14px] bg-background py-2">
                  <dd className="text-2xl leading-8 font-bold">{n}</dd>
                  <dt className="text-xs leading-4 text-muted-foreground">{l}</dt>
                </div>
              ))}
            </dl>
          ) : (
            <AttendanceButtons sessionId={nextSession.id} current={myAnswer && myAnswer !== "NO_ANSWER" ? myAnswer : null} />
          )}
        </CardSection>
      )}
      {myCallup && nextMatch && (
        <CallupCard callup={myCallup} matchLine={`${dayLabel(nextMatch.date)} · ${sessionMeta(nextMatch)}`} href={`/calendrier/${nextMatch.id}`} />
      )}
      {isCoach && nextMatch && (
        <Link href={`/convocations/${nextMatch.id}`} className="flex items-center gap-3.5 rounded-[20px] bg-card p-4 text-card-foreground">
          <span aria-hidden className="flex size-[52px] shrink-0 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
            <ClipboardList className="size-[30px]" />
          </span>
          <span className="flex grow flex-col gap-0.5">
            <span className="text-[17px] leading-[23px] font-semibold">Convocations</span>
            <span className="text-[13px] leading-[18px] text-muted-foreground">
              {sessionTitle(nextMatch)} · {nextMatch.callupsPublished ? "publiées" : "à publier"}
            </span>
          </span>
          <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
        </Link>
      )}
      {isCoach && team && (
        <Link href="/sante" className="flex items-center gap-3.5 rounded-[20px] bg-primary p-4 text-primary-foreground">
          <span aria-hidden className="flex size-[52px] shrink-0 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
            <HeartPulse className="size-[30px]" />
          </span>
          <span className="flex grow flex-col gap-0.5">
            <span className="text-[17px] leading-[23px] font-semibold">Santé de l&apos;équipe</span>
            <span className="text-[13px] leading-[18px] opacity-90">Ce que tes joueurs choisissent de partager</span>
          </span>
          <ChevronRight aria-hidden className="size-5 shrink-0" />
        </Link>
      )}
      {!isCoach && team && (
        <Link href="/systemes" className="flex items-center gap-3.5 rounded-[20px] bg-card p-4 text-card-foreground">
          <span aria-hidden className="flex size-[52px] shrink-0 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
            <Presentation className="size-[30px]" />
          </span>
          <span className="flex grow flex-col gap-0.5">
            <span className="text-[17px] leading-[23px] font-semibold">Systèmes de jeu</span>
            <span className="text-[13px] leading-[18px] text-muted-foreground">Les schémas de ton coach</span>
          </span>
          <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
        </Link>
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
            <span className="font-semibold">Mon équipe</span>
            <span className="text-sm text-muted-foreground">{team ? team.name : "Pas encore d'équipe."}</span>
            {roster.length > 0 && <span className="text-sm">{roster.map((m) => m.user.firstName).join(", ")}</span>}
          </span>
        </CardSection>
      ) : (
        <>
          <CardSection>
            <Link href={teamLink.href} className="flex min-h-11 items-center justify-between gap-3">
              <span className="flex flex-col">
                <span className="font-semibold">{teamLink.title}</span>
                <span className="text-sm text-muted-foreground">{teamLink.text}</span>
              </span>
              <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
            </Link>
          </CardSection>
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
