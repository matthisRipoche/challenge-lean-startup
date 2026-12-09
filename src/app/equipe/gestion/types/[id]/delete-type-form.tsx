"use client";

import { useActionState } from "react";

import { FormAlert } from "@/components/form-alert";
import { Button } from "@/components/ui/button";
import type { FormState } from "@/lib/form-state";

export function DeleteTypeForm({ action }: { action: () => Promise<FormState> }) {
  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <details className="text-sm">
      <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-destructive">Supprimer ce type</summary>
      <form action={formAction} className="flex flex-col gap-3 pb-1">
        <p className="text-muted-foreground">Ce type n&apos;a jamais servi. La suppression est définitive.</p>
        {state?.message && <FormAlert>{state.message}</FormAlert>}
        <Button type="submit" variant="destructive" size="lg" disabled={pending}>
          Oui, supprimer
        </Button>
      </form>
    </details>
  );
}
