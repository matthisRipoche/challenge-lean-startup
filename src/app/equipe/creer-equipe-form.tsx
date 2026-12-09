"use client";

import { useActionState, useState } from "react";

import { FormAlert } from "@/components/form-alert";
import { Button } from "@/components/ui/button";
import { CheckboxInput } from "@/components/ui/checkbox-input";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { OTHER_SPORT_ID, SPORT_TEMPLATES, STAT_TYPE_REMINDER, getSportTemplate, modeLabel } from "@/lib/stat-templates";

import { createTeamAction } from "./actions";

const sportClass =
  "flex min-h-11 cursor-pointer items-center justify-center rounded-lg border-[1.5px] border-input bg-card px-2 text-center text-sm font-semibold has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:border-ring has-focus-visible:ring-3 has-focus-visible:ring-ring/50";

export function CreerEquipeForm() {
  const [state, action, pending] = useActionState(createTeamAction, undefined);
  const errors = state?.errors ?? {};
  const values = state?.values ?? {};
  const [sport, setSport] = useState(values.sport || SPORT_TEMPLATES[0].id);
  const template = getSportTemplate(sport);

  return (
    <form action={action} className="flex flex-col gap-6">
      <FieldGroup>
        <Field data-invalid={!!errors.name}>
          <FieldLabel htmlFor="name">Nom de l&apos;équipe</FieldLabel>
          <Input id="name" name="name" placeholder="Volley Club des Lilas" defaultValue={values.name} maxLength={60} aria-invalid={!!errors.name} required />
          <FieldError>{errors.name?.[0]}</FieldError>
        </Field>
        <FieldSet data-invalid={!!errors.sport}>
          <FieldLegend variant="label">Sport</FieldLegend>
          <div className="grid grid-cols-3 gap-2">
            {[...SPORT_TEMPLATES.map((s) => ({ id: s.id, label: s.label })), { id: OTHER_SPORT_ID, label: "Autre sport" }].map((s) => (
              <label key={s.id} className={sportClass}>
                <input
                  type="radio"
                  name="sport"
                  value={s.id}
                  checked={sport === s.id}
                  onChange={() => setSport(s.id)}
                  className="sr-only"
                />
                {s.label}
              </label>
            ))}
          </div>
          <FieldError>{errors.sport?.[0]}</FieldError>
        </FieldSet>
        <FieldSet data-invalid={!!errors.typeCodes}>
          <FieldLegend variant="label">Tes stats de départ</FieldLegend>
          {template ? (
            <div key={template.id} className="flex flex-col">
              {template.types.map((type) => (
                <CheckboxInput key={type.code} name="typeCodes" value={type.code} defaultChecked>
                  <span className="font-semibold">{type.name}</span>{" "}
                  <span className="text-muted-foreground">
                    {type.code} · {modeLabel(type.mode)}
                  </span>
                </CheckboxInput>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Tu créeras tes types ensuite.</p>
          )}
          <FieldDescription>Décoche ce que tu ne veux pas. Tu pourras tout changer ensuite.</FieldDescription>
          <FieldDescription className="rounded-2xl border-[1.5px] border-primary bg-card p-4 text-card-foreground">
            {STAT_TYPE_REMINDER}
          </FieldDescription>
          <FieldError>{errors.typeCodes?.[0]}</FieldError>
        </FieldSet>
      </FieldGroup>
      {state?.message && <FormAlert>{state.message}</FormAlert>}
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Création…" : "Créer l'équipe"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">Tu deviens le coach. On te donne un code à partager à tes joueurs.</p>
    </form>
  );
}
