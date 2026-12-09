"use client";

import Link from "next/link";
import { Check, MessageSquare, Plus, Trash2, Undo2, X } from "lucide-react";
import { useState, useTransition } from "react";

import { FormAlert } from "@/components/form-alert";
import { Button } from "@/components/ui/button";
import { CardSection } from "@/components/ui/card-section";
import type { EntryResult, TapResult } from "@/lib/stat-entry";
import { computeStat, formatStat, type StatTypeInfo } from "@/lib/stats-compute";

import { addStatActionAction, deleteStatActionAction, markEntryDoneAction, undoLastStatActionAction } from "../actions";

type Action = { id: string; playerId: string; statTypeId: string; result: TapResult };
type Props = {
  sessionId: string;
  done: boolean;
  types: StatTypeInfo[];
  players: { id: string; firstName: string }[];
  actions: Action[];
};

const tapClass =
  "flex min-h-14 flex-1 items-center justify-center gap-2 rounded-2xl text-[15px] font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-50";

export function EntryClient({ sessionId, done, types, players, actions }: Props) {
  const [playerId, setPlayerId] = useState(players[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const mine = actions.filter((a) => a.playerId === playerId);
  const typeName = (id: string) => types.find((t) => t.id === id)?.name ?? "";

  function run(task: () => Promise<EntryResult>) {
    startTransition(async () => {
      const result = await task();
      setError(result.ok ? null : result.error);
    });
  }

  if (players.length === 0) {
    return (
      <CardSection>
        <p className="text-sm text-muted-foreground">Aucun joueur retenu pour ce match.</p>
      </CardSection>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div role="radiogroup" aria-label="Joueur" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {players.map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={p.id === playerId}
            onClick={() => setPlayerId(p.id)}
            className={`min-h-11 shrink-0 rounded-full border-[1.5px] px-4 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring ${
              p.id === playerId ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card"
            }`}
          >
            {p.firstName}
          </button>
        ))}
      </div>

      {error && <FormAlert>{error}</FormAlert>}

      {types.map((type) => {
        const value = computeStat(type.mode, mine.filter((a) => a.statTypeId === type.id));
        return (
          <CardSection key={type.id} aria-label={type.name}>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-[17px] leading-[23px]">{type.name}</h2>
              <span className="text-[15px] font-semibold" aria-live="polite">
                {formatStat(value)}
              </span>
            </div>
            {type.mode === "COUNTER" ? (
              <button
                type="button"
                disabled={pending}
                onClick={() => run(() => addStatActionAction({ sessionId, playerId, statTypeId: type.id, result: null }))}
                className={`${tapClass} bg-primary text-primary-foreground`}
              >
                <Plus aria-hidden className="size-5" />
                Ajouter
              </button>
            ) : (
              <div className="flex gap-2.5">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => run(() => addStatActionAction({ sessionId, playerId, statTypeId: type.id, result: "SUCCESS" }))}
                  className={`${tapClass} bg-face-4`}
                >
                  <Check aria-hidden className="size-5" />
                  Réussi
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => run(() => addStatActionAction({ sessionId, playerId, statTypeId: type.id, result: "FAILURE" }))}
                  className={`${tapClass} bg-face-2`}
                >
                  <X aria-hidden className="size-5" />
                  Raté
                </button>
              </div>
            )}
          </CardSection>
        );
      })}

      <Button type="button" variant="outline" size="lg" disabled={pending || actions.length === 0} onClick={() => run(() => undoLastStatActionAction(sessionId))}>
        <Undo2 aria-hidden />
        Annuler le dernier tap
      </Button>

      {mine.length > 0 && (
        <CardSection aria-label="Corriger une stat">
          <h2 className="text-[17px] leading-[23px]">Corriger</h2>
          <ul className="flex flex-col divide-y divide-border">
            {mine
              .slice(-8)
              .reverse()
              .map((a) => (
                <li key={a.id} className="flex min-h-11 items-center justify-between gap-3 text-sm">
                  <span>
                    {typeName(a.statTypeId)}
                    {a.result && <span className="text-muted-foreground"> · {a.result === "SUCCESS" ? "réussi" : "raté"}</span>}
                  </span>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => run(() => deleteStatActionAction(sessionId, a.id))}
                    aria-label={`Supprimer : ${typeName(a.statTypeId)}${a.result ? (a.result === "SUCCESS" ? ", réussi" : ", raté") : ""}`}
                    className="flex size-11 items-center justify-center rounded-lg text-destructive outline-none focus-visible:ring-3 focus-visible:ring-ring"
                  >
                    <Trash2 aria-hidden className="size-5" />
                  </button>
                </li>
              ))}
          </ul>
        </CardSection>
      )}

      <CardSection>
        {done ? (
          <p className="text-sm">Saisie terminée. Les joueurs voient leurs stats.</p>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">Les joueurs ne voient leurs stats qu&apos;une fois la saisie terminée.</p>
            <Button type="button" size="lg" disabled={pending} onClick={() => run(() => markEntryDoneAction(sessionId))}>
              Terminer la saisie
            </Button>
          </>
        )}
        <Link href={`/saisie/${sessionId}/avis`} className="flex min-h-11 items-center gap-2 text-sm font-semibold text-link hover:text-link-hover">
          <MessageSquare aria-hidden className="size-4" />
          Mon avis sur le match
        </Link>
      </CardSection>
    </div>
  );
}
