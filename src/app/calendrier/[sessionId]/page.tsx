import Link from "next/link";
import { ChevronRight, ClipboardList, PenLine, Smile, Video } from "lucide-react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { AttendanceButtons } from "@/components/attendance-buttons";
import { CallupCard } from "@/components/callup-ui";
import { countsLabel, SessionIcon, sessionMeta, StatusChip } from "@/components/attendance-ui";
import { FeelingFace } from "@/components/feeling-face";
import { PlaySystemList } from "@/components/play-system-list";
import { canAnswerAttendance } from "@/lib/attendance";
import { getAttendanceSummaries } from "@/lib/attendance-data";
import { getMyCallup } from "@/lib/callups-data";
import { globalMood, moodLabel, sessionTitle, slugFromMoment } from "@/lib/feeling";
import { getMyFeelings, getPseudonymId } from "@/lib/feeling-data";
import { dayLabel } from "@/lib/format";
import { listPlaySystems } from "@/lib/play-systems-data";
import { requireAccess } from "@/lib/session";
import { findMySession, listMyTeams } from "@/lib/team";

export default function SeancePage({ params }: PageProps<"/calendrier/[sessionId]">) {
  return (
    <Suspense>
      <Seance params={params} />
    </Suspense>
  );
}

async function Seance({ params }: { params: PageProps<"/calendrier/[sessionId]">["params"] }) {
  await connection();
  const { sessionId } = await params;
  const user = await requireAccess();
  // Séance d'une de mes équipes seulement : sinon 404, jamais les données d'une autre équipe.
  const [found, teams] = await Promise.all([findMySession(user.id, sessionId), listMyTeams(user.id)]);
  if (!found) notFound();
  const { session, team } = found;
  const summary = (await getAttendanceSummaries(team.id, [session.id])).get(session.id);
  if (!summary) notFound();

  const now = new Date();
  const open = canAnswerAttendance(session.date, now);
  const mine = user.role === "PLAYER" ? summary.rows.find((r) => r.playerId === user.id)?.status : undefined;
  // Convocation : le joueur ne reçoit que la sienne (RG-23). Match à venir seulement pour le coach.
  const isMatch = session.type === "MATCH";
  const myCallup = user.role === "PLAYER" && isMatch ? await getMyCallup(user.id, session.id) : null;

  const systems = isMatch ? await listPlaySystems(team.id, session.id) : [];

  return (
    <AppShell back={{ href: "/calendrier", label: "Calendrier" }}>
      <div className="flex items-center gap-3">
        <SessionIcon type={session.type} />
        <div className="flex flex-col gap-0.5">
          {teams.length > 1 && <span className="text-xs font-semibold">{team.name}</span>}
          <h1>{sessionTitle(session)}</h1>
          <p className="text-sm leading-5 text-muted-foreground first-letter:uppercase">
            {dayLabel(session.date)} · {sessionMeta(session)}
          </p>
        </div>
      </div>

      {myCallup && (
        <CallupCard callup={myCallup} matchLine={`${dayLabel(session.date)} · ${sessionMeta(session)}`} />
      )}
      {user.role === "PLAYER" && isMatch && !myCallup && open && (
        <p className="rounded-[18px] bg-card px-4 py-3 text-sm text-muted-foreground">Pas encore de convocation.</p>
      )}
      {user.role === "COACH" && isMatch && open && (
        <Link href={`/convocations/${session.id}`} className="flex min-h-11 items-center gap-3 rounded-[20px] bg-primary p-4 text-primary-foreground">
          <ClipboardList aria-hidden className="size-6 shrink-0" />
          <span className="grow text-[15px] leading-[21px] font-semibold">Convoquer les joueurs</span>
          <ChevronRight aria-hidden className="size-5 shrink-0" />
        </Link>
      )}

      {user.role === "COACH" && isMatch && (
        <Link href={`/saisie/${session.id}`} className="flex min-h-11 items-center gap-3 rounded-[20px] bg-primary p-4 text-primary-foreground">
          <PenLine aria-hidden className="size-6 shrink-0" />
          <span className="grow text-[15px] leading-[21px] font-semibold">Saisir les stats</span>
          <ChevronRight aria-hidden className="size-5 shrink-0" />
        </Link>
      )}

      {user.role === "COACH" && isMatch && !open && (
        <Link href={`/video/${session.id}`} className="flex min-h-11 items-center gap-3 rounded-[20px] bg-card p-4">
          <Video aria-hidden className="size-6 shrink-0 text-primary" />
          <span className="grow text-[15px] leading-[21px] font-semibold">Vidéo du match</span>
          <ChevronRight aria-hidden className="size-5 shrink-0" />
        </Link>
      )}

      {user.role === "PLAYER" && open && (
        <section aria-label="Ta réponse" className="flex flex-col gap-2.5 rounded-[20px] bg-card p-4">
          <span className="text-[15px] leading-[21px] font-semibold">Tu viens ?</span>
          <AttendanceButtons sessionId={session.id} current={mine && mine !== "NO_ANSWER" ? mine : null} />
        </section>
      )}
      {user.role === "PLAYER" && !open && (
        <p className="text-sm text-muted-foreground">Cette séance a commencé : les réponses sont fermées.</p>
      )}

      {user.role === "PLAYER" && <SessionFeeling userId={user.id} sessionId={session.id} moment={open ? "BEFORE" : "AFTER"} />}

      {isMatch && <PlaySystemList systems={systems} sessionId={session.id} canAdd={user.role === "COACH"} />}

      <section aria-labelledby="reponses" className="flex flex-col gap-2">
        <div className="flex flex-col gap-0.5">
          <h2 id="reponses" className="text-[13px] leading-[18px] font-semibold tracking-[0.04em] text-muted-foreground uppercase">
            Réponses de l&apos;équipe
          </h2>
          <p className="text-xs leading-4 text-muted-foreground">{countsLabel(summary)}</p>
        </div>
        <ul className="flex flex-col rounded-[18px] bg-card px-3.5 py-1">
          {summary.rows.map((row) => (
            <li key={row.playerId} className="flex min-h-[52px] items-center gap-3 border-b border-border last:border-b-0">
              <span aria-hidden className="flex size-[30px] shrink-0 items-center justify-center rounded-full bg-background text-xs font-bold">
                {row.firstName.charAt(0)}
              </span>
              <span className="grow text-[15px] leading-[21px] font-medium">{row.firstName}</span>
              <StatusChip status={row.status} />
            </li>
          ))}
        </ul>
      </section>
    </AppShell>
  );
}

// EF-50, EF-51 : le ressenti de cette séance, « avant » tant qu'elle n'a pas commencé, « après » ensuite.
// Lu pour le joueur connecté seulement : rien n'en est montré au coach ni à l'équipe.
async function SessionFeeling({ userId, sessionId, moment }: { userId: string; sessionId: string; moment: "BEFORE" | "AFTER" }) {
  const consented = (await getPseudonymId(userId)) !== null;
  const done = consented ? (await getMyFeelings(userId)).find((f) => f.sessionId === sessionId && f.moment === moment) : undefined;
  const mood = done ? globalMood(done) : null;
  const title = moment === "BEFORE" ? "Comment tu te sens ?" : "Comment c'était ?";

  return (
    <Link
      href={consented ? `/ressenti/${sessionId}/${slugFromMoment(moment)}` : "/consentement-ressenti"}
      className={`flex items-center gap-3.5 rounded-[20px] p-4 ${done ? "bg-card text-card-foreground" : "bg-primary text-primary-foreground"}`}
    >
      {mood ? (
        <span role="img" aria-label={moodLabel(mood)} className="flex size-[52px] shrink-0 items-center justify-center">
          <FeelingFace level={mood} className="size-11" />
        </span>
      ) : (
        <span aria-hidden className="flex size-[52px] shrink-0 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
          <Smile className="size-[30px]" />
        </span>
      )}
      <span className="flex grow flex-col gap-0.5">
        <span className="text-[17px] leading-[23px] font-semibold">{done ? "Ressenti noté" : title}</span>
        <span className="text-[13px] leading-[18px] opacity-90">
          {done ? "Modifier" : consented ? `${moment === "BEFORE" ? "Avant" : "Après"} la séance · 30 s` : "Active ton suivi du ressenti"}
        </span>
      </span>
      <ChevronRight aria-hidden className="size-5 shrink-0" />
    </Link>
  );
}
