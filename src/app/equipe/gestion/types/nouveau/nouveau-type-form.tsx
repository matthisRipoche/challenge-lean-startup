"use client";

import { useActionState } from "react";

import { FormAlert } from "@/components/form-alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { createStatTypeAction } from "../../actions";

const modeClass =
  "flex min-h-11 cursor-pointer flex-col gap-1 rounded-lg border-[1.5px] border-input bg-card p-3 text-sm has-checked:border-primary has-checked:ring-1 has-checked:ring-primary has-focus-visible:border-ring has-focus-visible:ring-3 has-focus-visible:ring-ring/50";

export function NouveauTypeForm() {
  const [state, action, pending] = useActionState(createStatTypeAction, undefined);
  const errors = state?.errors ?? {};
  const values = state?.values ?? {};

  return (
    <form action={action} className="flex flex-col gap-6">
      <FieldGroup>
        <Field data-invalid={!!errors.name}>
          <FieldLabel htmlFor="name">Nom</FieldLabel>
          <Input id="name" name="name" placeholder="Attaque" defaultValue={values.name} maxLength={40} aria-invalid={!!errors.name} required />
          <FieldError>{errors.name?.[0]}</FieldError>
        </Field>
        <Field data-invalid={!!errors.code}>
          <FieldLabel htmlFor="code">Code court</FieldLabel>
          <Input id="code" name="code" placeholder="ATT" defaultValue={values.code} maxLength={4} autoCapitalize="characters" autoComplete="off" aria-invalid={!!errors.code} required className="uppercase" />
          <FieldDescription>2 à 4 lettres ou chiffres, pour saisir vite.</FieldDescription>
          <FieldError>{errors.code?.[0]}</FieldError>
        </Field>
        <FieldSet data-invalid={!!errors.mode}>
          <FieldLegend variant="label">Mode</FieldLegend>
          <div className="grid grid-cols-2 gap-3">
            <label className={modeClass}>
              <input type="radio" name="mode" value="COUNTER" defaultChecked={values.mode === "COUNTER"} required className="sr-only" />
              <span className="font-semibold">Compteur</span>
              <span className="text-muted-foreground">On compte les actions.</span>
            </label>
            <label className={modeClass}>
              <input type="radio" name="mode" value="SUCCESS" defaultChecked={values.mode === "SUCCESS"} className="sr-only" />
              <span className="font-semibold">Réussite</span>
              <span className="text-muted-foreground">Réussi ou raté : on calcule un pourcentage.</span>
            </label>
          </div>
          <FieldDescription>Le mode ne change plus ensuite.</FieldDescription>
          <FieldError>{errors.mode?.[0]}</FieldError>
        </FieldSet>
      </FieldGroup>
      {state?.message && <FormAlert>{state.message}</FormAlert>}
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Création…" : "Créer le type"}
      </Button>
    </form>
  );
}
