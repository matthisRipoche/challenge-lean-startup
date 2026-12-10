// La convocation vue par le joueur (maquette « ConvocJoueur ») : sa réponse, le mot du coach, la suite.
import { Check, X } from "lucide-react";
import Link from "next/link";

import { sessionMeta } from "@/components/attendance-ui";
import { MatchHeader } from "@/components/match-header";
import { Picto } from "@/components/picto";
import { buttonVariants } from "@/components/ui/button";
import type { CallupContext, MyCallup } from "@/lib/callups-data";
import { CALLUP_LABELS } from "@/lib/callups";
import type { PlayerSession } from "@/lib/feeling-data";
import { sessionTitle } from "@/lib/feeling";
import { dayLabel, messageDateLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

const weekday = new Intl.DateTimeFormat("fr-FR", { weekday: "long", timeZone: "Europe/Paris" });

export function PlayerCallup({
  session,
  callup,
  context,
  next,
  children,
}: {
  session: PlayerSession;
  callup: MyCallup;
  context: CallupContext;
  next: PlayerSession | null;
  children?: React.ReactNode; // la réponse « présent / absent » d'un joueur retenu
}) {
  const Icon = callup.selected ? Check : X;
  return (
    <>
      <MatchHeader session={session} label="Match" />

      <section aria-label="Ma convocation" className={cn("flex flex-col items-center gap-2 rounded-2xl p-4 text-center", callup.selected ? "bg-secondary text-secondary-foreground" : "bg-[#ffe3ec]")}>
        <span aria-hidden className={cn("flex size-11 items-center justify-center rounded-xl", callup.selected ? "bg-foreground text-secondary" : "bg-card text-[#a3123f]")}>
          <Icon className="size-5" strokeWidth={3} />
        </span>
        <span className="flex flex-col">
          <span className="text-base font-semibold">
            {callup.selected ? CALLUP_LABELS.selected : CALLUP_LABELS.notSelected} {weekday.format(session.date)}
          </span>
          <span className="text-[13px] opacity-75">
            {context.selected} convoqué{context.selected > 1 ? "s" : ""} sur {context.total} cette fois
          </span>
        </span>
      </section>

      {callup.justification && (
        <section aria-labelledby="mot" className="flex flex-col gap-2">
          <h2 id="mot" className="text-xs leading-4 font-semibold tracking-[0.05em] text-muted-foreground uppercase">
            Le mot de ton coach
          </h2>
          <div className="flex items-start gap-3">
            <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-[13px] font-bold text-primary-foreground">
              {context.coachName?.charAt(0) ?? "C"}
            </span>
            <div className="flex grow flex-col gap-1.5 rounded-2xl rounded-tl-sm bg-card p-3.5">
              <p className="text-sm leading-[21px]">{callup.justification}</p>
              <p className="text-[11px] text-muted-foreground">
                {context.coachName ?? "Coach"} · {messageDateLabel(context.publishedAt)} · visible par toi et ton coach
              </p>
            </div>
          </div>
        </section>
      )}

      {children}

      {next && (
        <Link href={`/calendrier/${next.id}`} className="flex flex-col items-center gap-2 rounded-2xl bg-secondary p-4 text-center text-secondary-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring">
          <span aria-hidden className="flex size-11 items-center justify-center rounded-xl bg-foreground text-secondary">
            <Picto name="agenda" />
          </span>
          <span className="flex flex-col">
            <span className="text-xs font-semibold tracking-[0.05em] uppercase">La suite</span>
            <span className="text-base font-semibold first-letter:uppercase">
              {dayLabel(next.date)} · {sessionMeta(next)}
            </span>
            <span className="text-[13px]">{sessionTitle(next)}</span>
          </span>
        </Link>
      )}

      <Link href="/accueil" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "mt-auto border-input bg-card")}>
        Retour à l&apos;accueil
      </Link>
    </>
  );
}
