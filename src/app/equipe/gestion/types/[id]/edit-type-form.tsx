"use client";

import { useActionState } from "react";

import { FormAlert } from "@/components/form-alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { FormState } from "@/lib/form-state";

export function EditTypeForm({
  action,
  name,
  code,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  name: string;
  code: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const errors = state?.errors ?? {};
  const values = state?.values ?? { name, code };

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <FieldGroup>
        <Field data-invalid={!!errors.name}>
          <FieldLabel htmlFor="name">Nom</FieldLabel>
          <Input id="name" name="name" defaultValue={values.name} maxLength={40} aria-invalid={!!errors.name} required />
          <FieldError>{errors.name?.[0]}</FieldError>
        </Field>
        <Field data-invalid={!!errors.code}>
          <FieldLabel htmlFor="code">Code court</FieldLabel>
          <Input id="code" name="code" defaultValue={values.code} maxLength={4} autoCapitalize="characters" autoComplete="off" aria-invalid={!!errors.code} required className="uppercase" />
          <FieldDescription>2 à 4 lettres ou chiffres.</FieldDescription>
          <FieldError>{errors.code?.[0]}</FieldError>
        </Field>
      </FieldGroup>
      {state?.message && <FormAlert>{state.message}</FormAlert>}
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Enregistrement…" : "Enregistrer"}
      </Button>
    </form>
  );
}
