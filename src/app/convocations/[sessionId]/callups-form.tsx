"use client";

import { Check } from "lucide-react";
import { useActionState, useState } from "react";

import { StatusChip } from "@/components/attendance-ui";
import { FormAlert } from "@/components/form-alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { JUSTIFICATION_MAX } from "@/lib/callups";
import type { CallupEditorPlayer } from "@/lib/callups-data";

import { publishCallupsAction } from "../actions";

// Case à cocher = joueur retenu. Un non-coché doit avoir une justification (EF-21), que lui seul lira (RG-23).
// État contrôlé : après une erreur du serveur, rien de ce que le coach a saisi ne se perd.
// `closed` : le match a commencé, la liste se lit mais ne change plus.
export function CallupsForm({ sessionId, published, closed, players }: { sessionId: string; published: boolean; closed: boolean; players: CallupEditorPlayer[] }) {
  const [state, action, pending] = useActionState(publishCallupsAction, undefined);
  const [selected, setSelected] = useState<Record<string, boolean>>(() => Object.fromEntries(players.map((p) => [p.playerId, p.selected])));
  const [reasons, setReasons] = useState<Record<string, string>>(() => Object.fromEntries(players.map((p) => [p.playerId, p.justification])));

  const selectedCount = players.filter((p) => selected[p.playerId]).length;
  const missing = players.filter((p) => !selected[p.playerId] && reasons[p.playerId].trim() === "").length;
  const flagged = new Set(state?.status === "error" ? state.playerIds : []);

  return (
    <form action={action} className="flex flex-1 flex-col gap-3">
      <input type="hidden" name="sessionId" value={sessionId} />

      <div className="flex items-center justify-between gap-3">
        <span className="text-[15px] leading-[21px] font-semibold">
          {selectedCount} convoqué{selectedCount > 1 ? "s" : ""} sur {players.length}
        </span>
        <span className="text-xs leading-4 text-muted-foreground">{closed ? (published ? "Publiées" : "Jamais publiées") : published ? "Déjà publiées" : "Coche les joueurs retenus"}</span>
      </div>

      <ul className="flex flex-col gap-2">
        {players.map((p) => {
          const checked = selected[p.playerId];
          const invalid = !checked && (flagged.has(p.playerId) || (state?.status === "error" && reasons[p.playerId].trim() === ""));
          return (
            <li key={p.playerId} className={`flex flex-col rounded-2xl border-2 bg-card px-3 py-1.5 ${invalid ? "border-destructive" : "border-transparent"}`}>
              <input type="hidden" name="playerId" value={p.playerId} />
              <div className="flex min-h-11 items-center gap-3">
                {/* Bouton « case à cocher » plutôt qu'un input : après l'envoi, React réinitialise le formulaire et
                    remettrait une vraie case à sa valeur de départ. L'état vit dans React, l'envoi passe par un champ caché. */}
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  disabled={closed}
                  onClick={() => setSelected((s) => ({ ...s, [p.playerId]: !s[p.playerId] }))}
                  className="flex min-h-11 grow items-center gap-3 rounded-lg text-left outline-none focus-visible:ring-3 focus-visible:ring-ring"
                >
                  <span
                    aria-hidden
                    className={`flex size-7 shrink-0 items-center justify-center rounded-lg border-2 text-primary-foreground ${
                      checked ? "border-primary bg-primary" : "border-input bg-card"
                    }`}
                  >
                    {checked && <Check className="size-4" strokeWidth={3} />}
                  </span>
                  <span className="text-[15px] leading-[21px] font-medium">
                    <span className="sr-only">Convoquer </span>
                    {p.firstName}
                  </span>
                </button>
                {checked && <input type="hidden" name="selected" value={p.playerId} />}
                <StatusChip status={p.presence} />
              </div>
              {!checked && (
                <label className="flex flex-col gap-1 pb-2">
                  <span className="text-xs leading-4 font-semibold text-muted-foreground">Pourquoi pas retenu ? (seul ce joueur le voit)</span>
                  <Input
                    type="text"
                    name={`justification-${p.playerId}`}
                    value={reasons[p.playerId]}
                    maxLength={JUSTIFICATION_MAX}
                    disabled={closed}
                    onChange={(e) => setReasons((r) => ({ ...r, [p.playerId]: e.target.value }))}
                    aria-invalid={invalid}
                    placeholder="Ex. : on fait tourner, tu joues dimanche"
                    className="h-11 text-sm"
                  />
                </label>
              )}
            </li>
          );
        })}
      </ul>

      {state?.status === "error" && <FormAlert>{state.message}</FormAlert>}
      {state?.status === "ok" && (
        <p role="status" className="rounded-lg bg-secondary p-3 text-sm text-secondary-foreground">
          {state.message}
        </p>
      )}
      {!closed && state?.status !== "error" && missing > 0 && (
        <p className="text-center text-[13px] leading-[18px] text-muted-foreground">{missing === 1 ? "Il manque 1 justification" : `Il manque ${missing} justifications`}</p>
      )}

      {closed ? (
        <p className="text-center text-[13px] leading-[18px] text-muted-foreground">Le match a commencé : la convocation ne change plus.</p>
      ) : (
        <div className="sticky bottom-[calc(72px+env(safe-area-inset-bottom))] mt-auto -mx-4 bg-background px-4 pt-2 pb-3">
          <Button data-track="convocation-publier" type="submit" size="lg" disabled={pending} className="w-full">
            {pending ? "Envoi…" : published ? "Publier à nouveau" : "Publier les convocations"}
          </Button>
        </div>
      )}
    </form>
  );
}
