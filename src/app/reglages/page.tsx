import Link from "next/link";
import { ChevronRight, LifeBuoy } from "lucide-react";
import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { SwitchForm } from "@/components/switch-form";
import { Button } from "@/components/ui/button";
import { TeamSwitcher } from "@/components/team-switcher";
import { CardSection } from "@/components/ui/card-section";
import { getCycleEnabled, getMyFeelings, getMyTeamSessions, getPseudonymId } from "@/lib/feeling-data";
import { MOOD_WORDS, globalMood } from "@/lib/feeling";
import { requireRole } from "@/lib/session";
import { SHARING_CATEGORIES, SHARING_LABELS, getSharing } from "@/lib/sharing";
import { getMyTeam } from "@/lib/team";

import { withdrawConsentAction } from "../consentement-ressenti/actions";
import { setCycleEnabledAction, setSharingAction } from "./actions";

export default function ReglagesPage() {
  return (
    <Suspense>
      <Reglages />
    </Suspense>
  );
}

async function Reglages() {
  await connection();
  const user = await requireRole("PLAYER");
  const team = await getMyTeam(user.id);
  const consented = (await getPseudonymId(user.id)) !== null;
  const [sharing, cycleEnabled, feelings, sessions] = await Promise.all([
    getSharing(user.id),
    getCycleEnabled(user.id),
    getMyFeelings(user.id),
    getMyTeamSessions(user.id),
  ]);
  // Le plus récent (tri décroissant) parmi les séances de cette équipe : son coach ne voit pas les autres.
  const last = feelings.find((f) => sessions.some((s) => s.id === f.sessionId)) ?? null;

  // Aperçu : ce que le coach voit, ou « Non partagé ». Ce sont les données du joueur lui-même.
  const preview: Record<(typeof SHARING_CATEGORIES)[number], string> = {
    globalMood: last ? MOOD_WORDS[globalMood(last)] : "Pas de réponse",
    detail: last ? SHARING_LABELS.detail.shared : "Pas de réponse",
    comments: SHARING_LABELS.comments.shared,
    cycle: cycleEnabled ? SHARING_LABELS.cycle.shared : "Suivi coupé",
  };

  return (
    <AppShell back={{ href: "/accueil", label: "Accueil" }}>
      <div className="flex flex-col gap-1.5">
        <h1>Ce que voit ton coach</h1>
        <TeamSwitcher
          userId={user.id}
          fallback={<p className="text-sm font-semibold">{team ? team.name : "Rejoins une équipe pour choisir ce que tu partages."}</p>}
        />
        <p className="text-sm leading-[21px] text-muted-foreground">
          Par défaut, rien n&apos;est partagé. Tu changes d&apos;avis quand tu veux, ça compte tout de suite.
        </p>
      </div>

      <ul className="flex flex-col gap-2">
        {SHARING_CATEGORIES.map((category) => {
          const { name, description } = SHARING_LABELS[category];
          const unavailable = category === "cycle" && !cycleEnabled;
          return (
            <li key={category} className="flex items-center gap-3 rounded-2xl bg-card py-1.5 pr-2 pl-3.5">
              <span className="flex min-h-11 grow flex-col justify-center">
                <span className="text-[15px] leading-[21px] font-semibold">{name}</span>
                <span className="text-xs leading-[17px] text-muted-foreground">
                  {unavailable ? "Active d'abord le suivi du cycle, plus bas." : description}
                </span>
              </span>
              <SwitchForm action={setSharingAction} fields={{ category, ...(team && { teamId: team.id }) }} checked={sharing[category]} label={`Partager : ${name}`} disabled={unavailable || !team} />
            </li>
          );
        })}
      </ul>

      <div className="flex flex-col gap-2.5 rounded-[20px] bg-foreground p-4 text-background">
        <span className="text-xs font-semibold tracking-[0.04em] text-secondary uppercase">Aperçu côté coach</span>
        {SHARING_CATEGORIES.map((category) => (
          <div key={category} className="flex items-center justify-between gap-3 text-[13px] leading-[18px]">
            <span className="text-muted">{SHARING_LABELS[category].name}</span>
            <span className={sharing[category] ? "font-semibold text-secondary" : "font-semibold text-input"}>
              {sharing[category] ? preview[category] : "Non partagé"}
            </span>
          </div>
        ))}
      </div>

      <CardSection>
        <div className="flex items-center gap-3">
          <span className="flex min-h-11 grow flex-col justify-center">
            <span className="text-[15px] leading-[21px] font-semibold">Suivre mon cycle</span>
            <span className="text-xs leading-[17px] text-muted-foreground">Tu peux indiquer ta phase dans ton ressenti. Tu le coupes quand tu veux.</span>
          </span>
          <SwitchForm action={setCycleEnabledAction} fields={{}} checked={cycleEnabled} label="Suivre mon cycle" />
        </div>
      </CardSection>

      <CardSection>
        {consented ? (
          <details>
            <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold">Retirer mon accord au suivi</summary>
            <form action={withdrawConsentAction} className="flex flex-col gap-2.5 pt-1">
              <p className="text-xs leading-[17px] text-muted-foreground">Tes ressentis et tes notes vocales seront effacés pour de bon.</p>
              <Button type="submit" variant="destructive" size="lg">
                Retirer et effacer
              </Button>
            </form>
          </details>
        ) : (
          <Link href="/consentement-ressenti" className="flex min-h-11 items-center text-sm font-semibold text-link">
            Activer mon suivi du ressenti
          </Link>
        )}
      </CardSection>

      <Link href="/ressources" className="flex min-h-11 items-center gap-3 text-sm font-semibold">
        <LifeBuoy aria-hidden className="size-5 text-primary" />
        Si ça ne va pas, de l&apos;aide existe
        <ChevronRight aria-hidden className="ml-auto size-5 text-muted-foreground" />
      </Link>
      <p className="mt-auto text-center text-xs leading-[17px] text-muted-foreground">Si ça ne va pas, Lucidd te propose de l&apos;aide. Ton coach n&apos;est jamais prévenu.</p>
    </AppShell>
  );
}
