"use client";

import { useActionState } from "react";

import { FormAlert } from "@/components/form-alert";
import { Button } from "@/components/ui/button";

import { grantConsentAction } from "./actions";

export function ConsentForm() {
  const [state, action, pending] = useActionState(grantConsentAction, undefined);
  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-[18px] bg-card p-4 text-[15px] leading-[21px]">
        <input type="checkbox" name="consent" className="mt-0.5 size-5 shrink-0 accent-primary" />
        J&apos;accepte que Lucidd enregistre mon ressenti.
      </label>
      {state?.message && <FormAlert>{state.message}</FormAlert>}
      <Button type="submit" size="lg" disabled={pending}>
        Activer mon suivi
      </Button>
    </form>
  );
}
