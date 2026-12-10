"use client";

// Saisie (maquette) : un joueur à la fois, des compteurs réussis / ratés. Chaque appui est enregistré tout de suite :
// « + » ajoute une action, « − » retire la dernière du même genre.
import Link from "next/link";
import { Check, Minus, Plus } from "lucide-react";
import { useState, useTransition } from "react";

import { FormAlert } from "@/components/form-alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { CardSection } from "@/components/ui/card-section";
import type { EntryResult, TapResult } from "@/lib/stat-entry";
import { computeStat, formatStat, type StatTypeInfo } from "@/lib/stats-compute";

import { addStatActionAction, deleteStatActionAction, markEntryDoneAction } from "../actions";

type Action = { id: string; playerId: string; statTypeId: string; result: TapResult };
type Props = {
  sessionId: string;
  done: boolean;
  types: StatTypeInfo[];
  players: { id: string; firstName: string }[];
  actions: Action[];
};

const stepClass =
  "flex size-11 shrink-0 items-center justify-center rounded-xl bg-card outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-40";
const COUNTERS = [
  { result: "SUCCESS", label: "Réussis", one: "réussi" },
  { result: "FAILURE", label: "Ratés", one: "raté" },
] as const;

export function EntryClient({ sessionId, done, types, players, actions }: Props) {
  const [playerId, setPlayerId] = useState(players[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const mine = actions.filter((a) => a.playerId === playerId);
  const entered = players.filter((p) => actions.some((a) => a.playerId === p.id));
  const index = players.findIndex((p) => p.id === playerId);
  const player = players[index];

  function run(task: () => Promise<EntryResult>) {
    startTransition(async () => {
      const result = await task();
      setError(result.ok ? null : result.error);
    });
  }

  if (!player) {
    return (
      <CardSection>
        <p className="text-sm text-muted-foreground">Aucun joueur retenu pour ce match.</p>
      </CardSection>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <CardSection aria-label="Avancement de la saisie">
        <p className="text-base font-bold" aria-live="polite">
          {entered.length} joueurs sur {players.length} saisis
        </p>
        <div aria-hidden className="h-2 rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary" style={{ width: `${(entered.length / players.length) * 100}%` }} />
        </div>
      </CardSection>

      <div role="radiogroup" aria-label="Joueur" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {players.map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={p.id === playerId}
            onClick={() => setPlayerId(p.id)}
            className={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border-[1.5px] px-4 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring ${
              p.id === playerId ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card"
            }`}
          >
            {entered.includes(p) && <Check role="img" aria-label="Saisi" className="size-4" />}
            {p.firstName}
          </button>
        ))}
      </div>

      {error && <FormAlert>{error}</FormAlert>}

      <CardSection aria-label={`Stats de ${player.firstName}`} className="gap-0 divide-y divide-border">
        <div className="flex items-center justify-between gap-3 pb-3">
          <h2 className="text-lg font-bold">{player.firstName}</h2>
          <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${mine.length > 0 ? "bg-[#f2ffd0] text-[#3d5200]" : "bg-[#ffe3ec] text-[#a3123f]"}`}>
            {mine.length > 0 ? "Saisi" : "À saisir"}
          </span>
        </div>
        {types.map((type) => {
          const ofType = mine.filter((a) => a.statTypeId === type.id);
          return (
            <div key={type.id} className="flex flex-col gap-2 py-3 last:pb-0">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-[15px] font-semibold">{type.name}</h3>
                <span className="text-sm font-semibold" aria-live="polite">
                  {formatStat(computeStat(ofType))}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {COUNTERS.map(({ result, label, one }) => {
                  const same = ofType.filter((a) => a.result === result);
                  const last = same.at(-1);
                  return (
                    <div key={result} className="flex flex-col gap-1">
                      <span className="text-xs text-muted-foreground">{label}</span>
                      <div className="flex items-center justify-between rounded-2xl bg-background p-1">
                        <button
                          type="button"
                          disabled={pending || !last}
                          onClick={() => last && run(() => deleteStatActionAction(sessionId, last.id))}
                          aria-label={`${type.name} : retirer un ${one}`}
                          className={stepClass}
                        >
                          <Minus aria-hidden className="size-5" />
                        </button>
                        <span className="text-xl font-bold">{same.length}</span>
                        <button
                          type="button"
                          disabled={pending}
                          data-track="stat-ajouter"
                          onClick={() => run(() => addStatActionAction({ sessionId, playerId, statTypeId: type.id, result }))}
                          aria-label={`${type.name} : ajouter un ${one}`}
                          className={`${stepClass} ${result === "SUCCESS" ? "bg-face-4" : "bg-face-2"}`}
                        >
                          <Plus aria-hidden className="size-5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </CardSection>

      {players.length > 1 && (
        <button
          type="button"
          onClick={() => {
            setPlayerId(players[(index + 1) % players.length].id);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="min-h-14 rounded-full bg-foreground text-[15px] font-semibold text-background outline-none focus-visible:ring-3 focus-visible:ring-ring"
        >
          Joueur suivant
        </button>
      )}

      {done ? (
        <p className="text-center text-sm">Saisie terminée. Les joueurs voient leurs stats.</p>
      ) : (
        <>
          <Button data-track="saisie-terminer" type="button" size="lg" disabled={pending} onClick={() => run(() => markEntryDoneAction(sessionId))}>
            Terminer la saisie
          </Button>
          <p className="text-center text-xs text-muted-foreground">Les joueurs ne voient leurs stats qu&apos;une fois la saisie terminée.</p>
        </>
      )}
      <Link href={`/saisie/${sessionId}/avis`} className={buttonVariants({ variant: "outline", size: "lg", className: "border-input bg-card" })}>
        Fin du match : mon ressenti
      </Link>
    </div>
  );
}
