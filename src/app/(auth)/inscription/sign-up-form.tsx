"use client";

import Link from "next/link";
import { useActionState } from "react";

import { FormAlert } from "@/components/form-alert";
import { Button } from "@/components/ui/button";
import { CheckboxInput } from "@/components/ui/checkbox-input";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { signUpAction } from "./actions";

// Choix du rôle : boutons de 52 px, le sélectionné passe en vert vif.
const roleClass =
  "flex h-[52px] cursor-pointer items-center justify-center rounded-lg border-[1.5px] border-input bg-card text-[15px] font-semibold has-checked:border-secondary has-checked:bg-secondary has-checked:text-secondary-foreground has-focus-visible:border-ring has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-aria-invalid:border-destructive";

export function SignUpForm({ cguTexte }: { cguTexte: string[] }) {
  const [state, action, pending] = useActionState(signUpAction, undefined);
  const errors = state?.errors ?? {};
  const values = state?.values ?? {};

  return (
    <form action={action} className="flex flex-col gap-6">
      <FieldGroup>
        <Field data-invalid={!!errors.firstName}>
          <FieldLabel htmlFor="firstName">Prénom</FieldLabel>
          <Input id="firstName" name="firstName" autoComplete="given-name" defaultValue={values.firstName} aria-invalid={!!errors.firstName} required />
          <FieldError>{errors.firstName?.[0]}</FieldError>
        </Field>
        <Field data-invalid={!!errors.lastName}>
          <FieldLabel htmlFor="lastName">Nom</FieldLabel>
          <Input id="lastName" name="lastName" autoComplete="family-name" defaultValue={values.lastName} aria-invalid={!!errors.lastName} required />
          <FieldError>{errors.lastName?.[0]}</FieldError>
        </Field>
        <Field data-invalid={!!errors.email}>
          <FieldLabel htmlFor="email">E-mail</FieldLabel>
          <Input id="email" name="email" type="email" autoComplete="email" defaultValue={values.email} aria-invalid={!!errors.email} required />
          <FieldError>{errors.email?.[0]}</FieldError>
        </Field>
        <Field data-invalid={!!errors.password}>
          <FieldLabel htmlFor="password">Mot de passe</FieldLabel>
          <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} aria-invalid={!!errors.password} required />
          <FieldDescription>8 caractères minimum.</FieldDescription>
          <FieldError>{errors.password?.[0]}</FieldError>
        </Field>
        <Field data-invalid={!!errors.birthDate}>
          <FieldLabel htmlFor="birthDate">Date de naissance</FieldLabel>
          <Input id="birthDate" name="birthDate" type="date" autoComplete="bday" defaultValue={values.birthDate} aria-invalid={!!errors.birthDate} required />
          <FieldDescription className="rounded-2xl border-[1.5px] border-primary bg-card p-4 text-card-foreground">
            Si tu as moins de 15 ans, l&apos;accord d&apos;un parent sera demandé.
          </FieldDescription>
          <FieldError>{errors.birthDate?.[0]}</FieldError>
        </Field>
        <FieldSet data-invalid={!!errors.role}>
          <FieldLegend variant="label">Ton rôle</FieldLegend>
          <div className="grid grid-cols-2 gap-3">
            <label className={roleClass}>
              <input type="radio" name="role" value="PLAYER" defaultChecked={values.role === "PLAYER"} required className="sr-only" />
              Joueur
            </label>
            <label className={roleClass}>
              <input type="radio" name="role" value="COACH" defaultChecked={values.role === "COACH"} className="sr-only" />
              Coach
            </label>
          </div>
          <FieldError>{errors.role?.[0]}</FieldError>
        </FieldSet>
        <Field data-invalid={!!errors.cgu}>
          <div className="flex flex-col gap-1 rounded-2xl border-[1.5px] border-border bg-card p-4 text-[13px] text-muted-foreground">
            {cguTexte.map((phrase) => (
              <p key={phrase}>{phrase}</p>
            ))}
          </div>
          <CheckboxInput name="cgu" aria-invalid={!!errors.cgu} required>
            J&apos;accepte les CGU et la politique de confidentialité.
          </CheckboxInput>
          <FieldError>{errors.cgu?.[0]}</FieldError>
        </Field>
      </FieldGroup>
      {state?.message && <FormAlert>{state.message}</FormAlert>}
      <Button data-track="inscription" type="submit" size="lg" disabled={pending}>
        {pending ? "Création…" : "Créer mon compte"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        Déjà un compte ?{" "}
        <Link href="/connexion" className="font-semibold text-link underline underline-offset-4 hover:text-link-hover">
          Connecte-toi
        </Link>
      </p>
    </form>
  );
}
