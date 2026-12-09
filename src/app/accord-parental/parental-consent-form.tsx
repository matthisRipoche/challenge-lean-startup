"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { CheckboxInput } from "@/components/ui/checkbox-input";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { saveAccordParentalAction } from "./actions";

export function ParentalConsentForm({ texte }: { texte: string[] }) {
  const [state, action, pending] = useActionState(saveAccordParentalAction, undefined);
  const errors = state?.errors ?? {};

  return (
    <form action={action} className="flex flex-col gap-6">
      <FieldGroup>
        <Field data-invalid={!!errors.parentEmail}>
          <FieldLabel htmlFor="parentEmail">E-mail d&apos;un parent</FieldLabel>
          <Input id="parentEmail" name="parentEmail" type="email" defaultValue={state?.values?.parentEmail} aria-invalid={!!errors.parentEmail} required />
          <FieldError>{errors.parentEmail?.[0]}</FieldError>
        </Field>
        <Field data-invalid={!!errors.consent}>
          <div className="flex flex-col gap-1 rounded-2xl border-[1.5px] border-border bg-card p-4 text-[13px] text-muted-foreground">
            {texte.map((phrase) => (
              <p key={phrase}>{phrase}</p>
            ))}
          </div>
          <CheckboxInput name="consent" aria-invalid={!!errors.consent} required>
            Le parent a lu et accepte ce texte.
          </CheckboxInput>
          <FieldError>{errors.consent?.[0]}</FieldError>
        </Field>
      </FieldGroup>
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Enregistrement…" : "Valider l'accord"}
      </Button>
    </form>
  );
}
