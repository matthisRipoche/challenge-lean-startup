"use client";

import Link from "next/link";
import { Lock, PenLine, Droplet } from "lucide-react";
import { useActionState, useState } from "react";

import { CRITERION_ICONS } from "@/components/criterion-icon";
import { FeelingFace } from "@/components/feeling-face";
import { FormAlert } from "@/components/form-alert";
import { Button } from "@/components/ui/button";
import {
  COMMENT_MAX,
  CRITERIA,
  CRITERION_LABELS,
  CYCLE_PHASES,
  CYCLE_PHASE_LABELS,
  LEVELS,
  faceLabel,
  faceWord,
  type CyclePhaseValue,
  type FeelingMomentValue,
  type FeelingValues,
  type Level,
} from "@/lib/feeling";

import { saveFeelingAction } from "../../actions";

type Props = {
  sessionId: string;
  moment: FeelingMomentValue;
  initial: Partial<FeelingValues>;
  initialComment: string;
  initialCycle: CyclePhaseValue | null;
  cycleEnabled: boolean;
  sharedSummary: string | null; // null : rien n'est partagé
};

const toggleClass =
  "flex h-[46px] items-center justify-center gap-2 rounded-[14px] border-[1.5px] border-input bg-card text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring aria-expanded:border-primary";

export function FeelingForm({ sessionId, moment, initial, initialComment, initialCycle, cycleEnabled, sharedSummary }: Props) {
  const [state, action, pending] = useActionState(saveFeelingAction, undefined);
  const [values, setValues] = useState<Partial<FeelingValues>>(initial);
  const [showComment, setShowComment] = useState(initialComment !== "");
  const [showCycle, setShowCycle] = useState(initialCycle !== null);
  const [comment, setComment] = useState(initialComment);

  const count = CRITERIA.filter((c) => values[c]).length;
  const complete = count === CRITERIA.length;

  return (
    <form action={action} className="flex flex-1 flex-col gap-3">
      <input type="hidden" name="sessionId" value={sessionId} />
      <input type="hidden" name="moment" value={moment} />

      <div className="flex flex-col gap-2">
        {CRITERIA.map((criterion) => {
          const Icon = CRITERION_ICONS[criterion];
          const chosen = values[criterion];
          return (
            <fieldset key={criterion} className="flex min-w-0 flex-col gap-1.5 rounded-2xl bg-card px-2.5 py-2">
              <legend className="sr-only">{CRITERION_LABELS[criterion]}</legend>
              <div aria-hidden className="flex h-[22px] items-center gap-2">
                <Icon className="size-5 text-primary" />
                <span className="text-sm font-semibold">{CRITERION_LABELS[criterion]}</span>
                <span className="ml-auto text-xs text-muted-foreground">{chosen ? faceWord(criterion, chosen) : ""}</span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {LEVELS.map((level) => (
                  <label
                    key={level}
                    className={`flex h-11 cursor-pointer items-center justify-center rounded-[14px] border-[3px] bg-card has-focus-visible:ring-3 has-focus-visible:ring-ring ${
                      chosen === level ? "border-primary" : "border-transparent"
                    } ${chosen && chosen !== level ? "opacity-45" : ""}`}
                  >
                    <input
                      type="radio"
                      name={criterion}
                      value={level}
                      checked={chosen === level}
                      onChange={() => setValues((v) => ({ ...v, [criterion]: level as Level }))}
                      className="sr-only"
                    />
                    <span className="sr-only">{faceLabel(criterion, level)}</span>
                    <FeelingFace level={level} className="size-[34px]" />
                  </label>
                ))}
              </div>
            </fieldset>
          );
        })}
      </div>

      <div className={`grid gap-2.5 ${cycleEnabled ? "grid-cols-2" : "grid-cols-1"}`}>
        <button type="button" aria-expanded={showComment} onClick={() => setShowComment((s) => !s)} className={toggleClass}>
          <PenLine aria-hidden className="size-[18px]" />
          Écrire un mot
        </button>
        {cycleEnabled && (
          <button type="button" aria-expanded={showCycle} onClick={() => setShowCycle((s) => !s)} className={toggleClass}>
            <Droplet aria-hidden className="size-[18px]" />
            Mon cycle
          </button>
        )}
      </div>

      {showComment && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="comment" className="text-[13px] text-muted-foreground">
            Un mot pour toi, facultatif.
          </label>
          <textarea
            id="comment"
            name="comment"
            rows={3}
            maxLength={COMMENT_MAX}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="w-full rounded-lg border-[1.5px] border-input bg-card p-3 text-[15px] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
          <span className="text-right text-xs text-muted-foreground">
            {comment.length}/{COMMENT_MAX}
          </span>
        </div>
      )}

      {cycleEnabled && showCycle && (
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1 text-[13px] text-muted-foreground">Où en es-tu, facultatif ?</legend>
          <div className="grid grid-cols-2 gap-2">
            {CYCLE_PHASES.map((phase) => (
              <label
                key={phase}
                className="flex min-h-11 cursor-pointer items-center justify-center rounded-[14px] border-[1.5px] border-input bg-card px-2 text-center text-sm has-checked:border-primary has-checked:ring-1 has-checked:ring-primary has-focus-visible:ring-3 has-focus-visible:ring-ring"
              >
                <input type="radio" name="cyclePhase" value={phase} defaultChecked={initialCycle === phase} className="sr-only" />
                {CYCLE_PHASE_LABELS[phase]}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <Link
        href="/reglages"
        className="flex min-h-11 items-center gap-2.5 rounded-[14px] bg-primary/10 px-3.5 text-[13px] leading-[18px] text-foreground"
      >
        <Lock aria-hidden className="size-[18px] shrink-0 text-primary" />
        <span className="grow">{sharedSummary ?? "Privé · ton coach ne voit rien"}</span>
        <span className="font-semibold text-link">Gérer</span>
      </Link>

      {state?.message && <FormAlert>{state.message}</FormAlert>}

      <div className="sticky bottom-[calc(72px+env(safe-area-inset-bottom))] mt-auto -mx-4 bg-background px-4 pt-2 pb-3">
        <Button type="submit" size="lg" disabled={!complete || pending} className="w-full">
          {pending ? "Envoi…" : complete ? "Valider" : `Valider · ${count}/5`}
        </Button>
      </div>
    </form>
  );
}
