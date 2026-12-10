"use client";

import { useActionState, useEffect, useRef } from "react";

import { FormAlert } from "@/components/form-alert";
import { Button } from "@/components/ui/button";
import { MESSAGE_MAX } from "@/lib/team-message";

import { postMessageAction } from "./actions";

export function MessageForm({ teamId }: { teamId: string }) {
  const [state, action, pending] = useActionState(postMessageAction, undefined);
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.status === "ok") ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} action={action} className="flex flex-col gap-3">
      <input type="hidden" name="teamId" value={teamId} />
      <label htmlFor="body" className="text-[13px] text-muted-foreground">
        Un mot pour tout le groupe.
      </label>
      <textarea
        id="body"
        name="body"
        rows={3}
        maxLength={MESSAGE_MAX}
        required
        className="w-full rounded-lg border-[1.5px] border-input bg-card p-3 text-[15px] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      />
      {state && (state.status === "error" ? <FormAlert>{state.message}</FormAlert> : <p role="status" className="text-sm">{state.message}</p>)}
      <Button data-track="message-envoyer" type="submit" size="lg" disabled={pending}>
        Envoyer
      </Button>
    </form>
  );
}
