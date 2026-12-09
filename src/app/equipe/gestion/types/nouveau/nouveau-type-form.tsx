"use client";

import { useActionState } from "react";

import { FormAlert } from "@/components/form-alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { createStatTypeAction } from "../../actions";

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
      </FieldGroup>
      {state?.message && <FormAlert>{state.message}</FormAlert>}
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Création…" : "Créer le type"}
      </Button>
    </form>
  );
}
