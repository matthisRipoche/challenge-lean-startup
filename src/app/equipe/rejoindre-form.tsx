"use client";

import { useActionState } from "react";

import { FormAlert } from "@/components/form-alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { joinTeamAction } from "./actions";

export function RejoindreForm() {
  const [state, action, pending] = useActionState(joinTeamAction, undefined);

  return (
    <form action={action} className="flex flex-col gap-5">
      <Field>
        <FieldLabel htmlFor="code">Code d&apos;équipe</FieldLabel>
        <Input
          id="code"
          name="code"
          placeholder="LILAS7"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={20}
          aria-invalid={!!state?.message}
          required
          className="h-[60px] text-2xl font-semibold uppercase tracking-[0.3em]"
        />
        <FieldDescription>Ton coach te donne ce code de 6 caractères.</FieldDescription>
      </Field>
      {state?.message && <FormAlert>{state.message}</FormAlert>}
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Un instant…" : "Rejoindre l'équipe"}
      </Button>
    </form>
  );
}
