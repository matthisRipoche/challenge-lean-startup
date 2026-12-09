"use client";

import { useActionState, useState } from "react";

import { FeelingFace } from "@/components/feeling-face";
import { FormAlert } from "@/components/form-alert";
import { Button } from "@/components/ui/button";
import { LEVELS, MOOD_WORDS, type Level } from "@/lib/feeling";
import { REVIEW_COMMENT_MAX } from "@/lib/stat-entry";

import { saveCoachReviewAction } from "../../actions";

export function ReviewForm({ sessionId, initialRating, initialComment }: { sessionId: string; initialRating: number | null; initialComment: string }) {
  const [state, action, pending] = useActionState(saveCoachReviewAction, undefined);
  const [rating, setRating] = useState<number | null>(initialRating);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="sessionId" value={sessionId} />
      <fieldset className="flex flex-col gap-2 rounded-2xl bg-card p-3">
        <legend className="sr-only">Ton ressenti sur le match</legend>
        <div className="grid grid-cols-5 gap-1.5">
          {LEVELS.map((level) => (
            <label
              key={level}
              className={`flex h-14 cursor-pointer items-center justify-center rounded-[14px] border-[3px] has-focus-visible:ring-3 has-focus-visible:ring-ring ${
                rating === level ? "border-primary" : "border-transparent"
              } ${rating && rating !== level ? "opacity-45" : ""}`}
            >
              <input type="radio" name="rating" value={level} checked={rating === level} onChange={() => setRating(level)} className="sr-only" />
              <span className="sr-only">{MOOD_WORDS[level as Level]}</span>
              <FeelingFace level={level} className="size-10" />
            </label>
          ))}
        </div>
        <p className="h-5 text-center text-sm text-muted-foreground">{rating ? MOOD_WORDS[rating as Level] : ""}</p>
      </fieldset>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="comment" className="text-[13px] text-muted-foreground">
          Un mot, facultatif.
        </label>
        <textarea
          id="comment"
          name="comment"
          rows={3}
          maxLength={REVIEW_COMMENT_MAX}
          defaultValue={initialComment}
          className="w-full rounded-lg border-[1.5px] border-input bg-card p-3 text-[15px] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      </div>
      {state && (state.status === "error" ? <FormAlert>{state.message}</FormAlert> : <p role="status" className="text-sm">{state.message}</p>)}
      <Button type="submit" size="lg" disabled={pending || rating === null}>
        Enregistrer
      </Button>
    </form>
  );
}
