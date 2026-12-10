"use client";

import { useActionState } from "react";

import { FormAlert } from "@/components/form-alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { deleteAccountAction } from "./actions";

export function DeleteForm() {
  const [state, action, pending] = useActionState(deleteAccountAction, undefined);
  return (
    <form action={action} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        Écris SUPPRIMER pour confirmer
        <Input name="confirmation" autoComplete="off" autoCapitalize="characters" required />
      </label>
      {state?.message && <FormAlert>{state.message}</FormAlert>}
      <Button type="submit" variant="destructive" size="lg" disabled={pending}>
        {pending ? "Suppression…" : "Supprimer définitivement mon compte"}
      </Button>
    </form>
  );
}
