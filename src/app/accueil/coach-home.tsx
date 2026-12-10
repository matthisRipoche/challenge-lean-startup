import { Avatar } from "@/components/avatar";
import Link from "next/link";
import { ChevronRight, Megaphone } from "lucide-react";

import { CoachMood } from "@/components/coach-mood";
import { FeelingFace } from "@/components/feeling-face";
import { Picto } from "@/components/picto";
import { sessionMeta } from "@/components/attendance-ui";
import { CardSection } from "@/components/ui/card-section";
import { getAttendanceSummaries, getNextSession } from "@/lib/attendance-data";
import { getNextMatch } from "@/lib/callups-data";
import { CRITERIA, MOOD_WORDS, faceLabel, sessionTitle, type Level } from "@/lib/feeling";
import { dayLabel } from "@/lib/format";
import { getTeamHealth, type TeamHealthRow } from "@/lib/team-health";
import { getLatestMessage } from "@/lib/team-message-data";

const averageFormat = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const eyebrow = "text-xs leading-4 font-semibold tracking-[0.05em] text-muted-foreground uppercase";

// Ce que le coach voit de l'humeur d'un joueur, s'il la partage. La vue est déjà filtrée côté serveur.
const sharedMood = (row: TeamHealthRow) => (row.view.state === "partage" ? row.view.globalMood : undefined);

// Ligne « à surveiller » : ce que le joueur a partagé, rien d'autre.
function alertDetail(row: TeamHealthRow): string {
  const view = row.view;
  if (view.state !== "partage") return "";
  if (!view.detail) return "Humeur seule partagée";
  const low = CRITERIA.filter((c) => view.detail![c] <= 2)
    .slice(0, 2)
    .map((c) => faceLabel(c, view.detail![c]));
  return low.length > 0 ? low.join(" · ") : `Humeur : ${MOOD_WORDS[view.globalMood as Level].toLowerCase()}`;
}

// EF-60 : l'accueil du coach est la forme de son équipe. Le joueur en difficulté se lit sans faire défiler.
export async function CoachHome({ teamId, firstName, effectifHref }: { teamId: string; firstName: string; effectifHref: string }) {
  const now = new Date();
  const [health, nextMatch, nextSession, message] = await Promise.all([
    getTeamHealth(teamId),
    getNextMatch(teamId, now),
    getNextSession(teamId, now),
    getLatestMessage(teamId),
  ]);
  if (!health) return null;
  const summary = nextSession ? (await getAttendanceSummaries(teamId, [nextSession.id])).get(nextSession.id) : undefined;

  const alerts = health.rows.filter((row) => row.low);
  const others = health.rows.filter((row) => !row.low);
  // Comptes tirés de ce que les joueurs partagent, jamais de ce qu'ils gardent pour eux (RG-12).
  const good = health.rows.filter((row) => (sharedMood(row) ?? 0) >= 4).length;
  const average = health.rows.filter((row) => sharedMood(row) === 3).length;
  const hidden = health.rows.filter((row) => row.view.state === "non-partage" || (row.view.state === "partage" && row.view.globalMood === undefined)).length;
  const segments = [
    { n: good, color: "bg-secondary" },
    { n: average, color: "bg-white" },
    { n: alerts.length, color: "bg-destructive-bright" },
    { n: health.rows.length - good - average - alerts.length, color: "bg-white/25" },
  ];

  const links = [
    {
      href: "/groupe",
      icon: Megaphone,
      title: "Message au groupe",
      text: message ? message.body : "Un mot court pour toute l'équipe",
    },
    ...(nextSession && summary && nextSession.id !== nextMatch?.id
      ? [
          {
            href: `/calendrier/${nextSession.id}`,
            picto: "agenda" as const,
            title: `${sessionTitle(nextSession)} · ${dayLabel(nextSession.date)}`,
            text: `${summary.present} présents · ${summary.absent} absents · ${summary.noAnswer} sans réponse`,
          },
        ]
      : []),
    { href: effectifHref, picto: "equipe" as const, title: "Effectif de l'équipe", text: health.teamName },
    { href: "/equipe/gestion/types", picto: "stats" as const, title: "Types de stats", text: "Ce que tu notes pendant le match" },
  ];

  return (
    <>
      <div className="flex flex-col gap-0.5">
        <p className="text-[15px] text-muted-foreground">
          Salut <b className="text-foreground">{firstName}</b>
        </p>
        <h1>
          La <span className="accent">forme</span> de ton équipe
        </h1>
      </div>

      <section aria-label="Humeur moyenne de l'équipe" className="flex flex-col gap-3 rounded-2xl bg-linear-135 from-[#5a1fd1] to-[#7f3cee] p-4 text-white">
        {health.mood ? (
          <div className="flex items-center gap-3.5">
            <FeelingFace level={Math.round(health.mood.average) as Level} className="size-11" />
            <span className="text-[40px] leading-none font-extrabold italic">{averageFormat.format(health.mood.average)}</span>
            <span className="flex flex-col">
              <span className="text-[15px] font-semibold">Humeur moyenne / 5</span>
              <span className="text-xs opacity-85">
                {health.mood.players} joueurs qui la partagent, 7 derniers jours
              </span>
            </span>
          </div>
        ) : (
          <p className="text-sm">Pas de moyenne : il faut au moins 5 joueurs qui partagent leur humeur cette semaine.</p>
        )}
        <span aria-hidden className="flex h-2.5 gap-[3px] overflow-hidden rounded-full">
          {segments.map(({ n, color }) => n > 0 && <span key={color} className={color} style={{ flex: n }} />)}
        </span>
      </section>

      <dl className="grid grid-cols-3 gap-2.5">
        {[
          { n: good, label: "en forme", style: "bg-[#f1ffd0] text-[#3d5200]" },
          { n: alerts.length, label: "à surveiller", style: "bg-[#ffe3ec] text-[#a3123f]" },
          { n: hidden, label: "non partagé", style: "bg-card text-muted-foreground" },
        ].map(({ n, label, style }) => (
          <div key={label} className={`flex flex-col-reverse rounded-2xl p-3.5 ${style}`}>
            <dt className="text-xs">{label}</dt>
            <dd className="text-[26px] leading-8 font-extrabold text-foreground">{n}</dd>
          </div>
        ))}
      </dl>

      {nextMatch && (
        <Link data-track="convocation-ouvrir" href={`/convocations/${nextMatch.id}`} className="flex items-center gap-3 rounded-2xl border-[1.5px] border-primary/30 bg-card p-4">
          <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Picto name="agenda" />
          </span>
          <span className="flex grow flex-col">
            <span className="text-xs text-muted-foreground">
              Prochain match · {dayLabel(nextMatch.date)} · {sessionMeta(nextMatch)}
            </span>
            <span className="text-[15px] font-bold">
              {sessionTitle(nextMatch)} · convocation {nextMatch.callupsPublished ? "envoyée" : "à envoyer"}
            </span>
          </span>
          <ChevronRight aria-hidden className="size-5 shrink-0" />
        </Link>
      )}

      {alerts.length > 0 && (
        <section aria-labelledby="alertes" className="flex flex-col gap-2">
          <h2 id="alertes" className={eyebrow}>
            À surveiller
          </h2>
          <ul className="flex flex-col gap-2">
            {alerts.map((row) => (
              <li key={row.playerId}>
                <Link href={`/sante/${row.playerId}`} className="flex min-h-[72px] items-center gap-3 rounded-2xl border-2 border-destructive-bright bg-card p-3.5">
                  <CoachMood view={row.view} size="size-11" />
                  <span className="flex grow flex-col">
                    <span className="text-base font-bold">{row.firstName}</span>
                    <span className="text-[13px] text-muted-foreground">{alertDetail(row)}</span>
                  </span>
                  <ChevronRight aria-hidden className="size-5 shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="equipe" className="flex flex-col gap-2">
        <h2 id="equipe" className={eyebrow}>
          Toute l&apos;équipe
        </h2>
        <CardSection className="gap-0 py-1">
          <ul className="flex flex-col divide-y divide-border">
            {others.map((row) => {
              const mood = sharedMood(row);
              return (
                <li key={row.playerId}>
                  <Link href={`/sante/${row.playerId}`} className="flex min-h-14 items-center gap-3">
                    <Avatar userId={row.playerId} name={row.firstName} className="size-[30px] bg-background text-xs" />
                    <span className={`grow text-[15px] font-medium ${mood ? "" : "text-muted-foreground"}`}>{row.firstName}</span>
                    {mood ? (
                      <span className={`flex items-center gap-1.5 rounded-full py-1 pr-2.5 pl-1 text-[11px] font-semibold ${mood >= 4 ? "bg-[#f2ffd0] text-[#3d5200]" : "bg-muted text-muted-foreground"}`}>
                        <FeelingFace level={mood} className="size-5" />
                        {MOOD_WORDS[mood]}
                      </span>
                    ) : (
                      <CoachMood view={row.view} />
                    )}
                    <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </CardSection>
        <p className="text-center text-xs leading-[17px] text-muted-foreground">
          Tu vois seulement ce que chaque joueur choisit de partager. Le reste reste privé.
        </p>
      </section>

      <CardSection className="gap-0 py-1">
        <ul className="flex flex-col divide-y divide-border">
          {links.map(({ href, icon: Icon, picto, title, text }) => (
            <li key={href}>
              <Link href={href} className="flex min-h-14 items-center gap-3">
                <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  {picto ? <Picto name={picto} /> : Icon && <Icon className="size-5" />}
                </span>
                <span className="flex min-w-0 grow flex-col">
                  <span className="text-[15px] font-semibold">{title}</span>
                  <span className="truncate text-xs text-muted-foreground">{text}</span>
                </span>
                <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      </CardSection>
    </>
  );
}
