"use client";

import { useActionState, useState } from "react";

import { FormAlert } from "@/components/form-alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { OPPONENT_MAX, PLACE_MAX } from "@/lib/new-session";

import { createSessionAction } from "./actions";

const choiceClass =
  "flex h-[52px] cursor-pointer items-center justify-center rounded-lg border-[1.5px] border-input bg-card text-[15px] font-semibold has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring";

export function SessionForm({ teamId }: { teamId: string }) {
  const [state, action, pending] = useActionState(createSessionAction, undefined);
  const values = state?.values ?? {};
  const [type, setType] = useState(values.type || "TRAINING");

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="teamId" value={teamId} />
      <fieldset className="grid grid-cols-2 gap-2.5">
        <legend className="sr-only">Type de séance</legend>
        {[
          ["TRAINING", "Entraînement"],
          ["MATCH", "Match"],
        ].map(([value, label]) => (
          <label key={value} className={choiceClass}>
            <input type="radio" name="type" value={value} checked={type === value} onChange={() => setType(value)} className="sr-only" />
            {label}
          </label>
        ))}
      </fieldset>
      <div className="grid grid-cols-2 gap-2.5">
        <label className="flex flex-col gap-1.5 text-[13px] text-muted-foreground">
          Date
          <Input type="date" name="date" defaultValue={values.date} required />
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] text-muted-foreground">
          Heure
          <Input type="time" name="time" defaultValue={values.time} required />
        </label>
      </div>
      {type === "MATCH" && (
        <>
          <label className="flex flex-col gap-1.5 text-[13px] text-muted-foreground">
            Adversaire
            <Input name="opponent" defaultValue={values.opponent} maxLength={OPPONENT_MAX} required />
          </label>
          <fieldset className="grid grid-cols-2 gap-2.5">
            <legend className="sr-only">Lieu</legend>
            {[
              ["home", "Domicile"],
              ["away", "Extérieur"],
            ].map(([value, label]) => (
              <label key={value} className={choiceClass}>
                <input type="radio" name="venue" value={value} defaultChecked={(values.venue || "home") === value} className="sr-only" />
                {label}
              </label>
            ))}
          </fieldset>
        </>
      )}
      <label className="flex flex-col gap-1.5 text-[13px] text-muted-foreground">
        Gymnase (facultatif)
        <Input name="place" defaultValue={values.place} maxLength={PLACE_MAX} placeholder="Gymnase des Lilas" />
      </label>
      {state?.message && <FormAlert>{state.message}</FormAlert>}
      <Button data-track="seance-ajouter" type="submit" size="lg" disabled={pending}>
        {pending ? "Ajout…" : "Ajouter la séance"}
      </Button>
    </form>
  );
}
