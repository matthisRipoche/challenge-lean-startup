"use client";

import { useActionState } from "react";

import { FormAlert } from "@/components/form-alert";
import { Button } from "@/components/ui/button";
import { CardSection } from "@/components/ui/card-section";
import { Input } from "@/components/ui/input";

import { saveScoreAction } from "./score-actions";

export function ScoreForm({ sessionId, scoreHome, scoreAway }: { sessionId: string; scoreHome: number | null; scoreAway: number | null }) {
  const [state, action, pending] = useActionState(saveScoreAction, undefined);
  const fields = [
    { name: "scoreHome", label: "Local", value: scoreHome },
    { name: "scoreAway", label: "Visiteur", value: scoreAway },
  ];

  return (
    <CardSection aria-label="Score du match">
      <h2 className="text-base font-semibold">Score</h2>
      <form action={action} className="flex flex-col gap-3">
        <input type="hidden" name="sessionId" value={sessionId} />
        <div className="grid grid-cols-2 gap-2.5">
          {fields.map(({ name, label, value }) => (
            <label key={`${name}-${value}`} className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              {label}
              <Input name={name} inputMode="numeric" pattern="[0-9]*" maxLength={3} defaultValue={value ?? ""} className="h-14 text-center text-2xl font-bold" />
            </label>
          ))}
        </div>
        {state?.status === "error" && <FormAlert>{state.message}</FormAlert>}
        {state?.status === "ok" && (
          <p role="status" className="text-center text-sm">
            {state.message}
          </p>
        )}
        <Button type="submit" variant="outline" size="lg" disabled={pending} className="border-input">
          {pending ? "Envoi…" : "Enregistrer le score"}
        </Button>
      </form>
    </CardSection>
  );
}
