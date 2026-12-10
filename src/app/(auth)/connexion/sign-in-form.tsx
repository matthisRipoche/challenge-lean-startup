"use client";

import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";

import { FormAlert } from "@/components/form-alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel, FieldSeparator } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { signInAction } from "./actions";

export function SignInForm() {
  const [state, action, pending] = useActionState(signInAction, undefined);
  const [showPassword, setShowPassword] = useState(false);
  const errors = state?.errors ?? {};

  return (
    <div className="flex flex-col gap-7">
      <form action={action} className="flex flex-col gap-6">
        <FieldGroup>
          <Field data-invalid={!!errors.email}>
            <FieldLabel htmlFor="email">E-mail</FieldLabel>
            <Input id="email" name="email" type="email" autoComplete="email" placeholder="toi@exemple.fr" defaultValue={state?.values?.email} aria-invalid={!!errors.email} required />
            <FieldError>{errors.email?.[0]}</FieldError>
          </Field>
          <Field data-invalid={!!errors.password}>
            <FieldLabel htmlFor="password">Mot de passe</FieldLabel>
            <div className="relative">
              <Input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" className="pr-14" aria-invalid={!!errors.password} required />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Cacher le mot de passe" : "Afficher le mot de passe"}
                aria-pressed={showPassword}
                className="absolute top-1 right-1 flex size-11 items-center justify-center rounded-lg text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring"
              >
                {showPassword ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
              </button>
            </div>
            <FieldError>{errors.password?.[0]}</FieldError>
          </Field>
        </FieldGroup>
        {state?.message && <FormAlert>{state.message}</FormAlert>}
        <Button data-track="connexion" type="submit" size="lg" disabled={pending}>
          {pending ? "Connexion…" : "Se connecter"}
        </Button>
      </form>
      <FieldSeparator>Nouveau ici ?</FieldSeparator>
      <Link href="/inscription" className={buttonVariants({ variant: "secondary", size: "lg" })}>
        Créer un compte
      </Link>
    </div>
  );
}
