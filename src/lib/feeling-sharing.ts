// Filtre de partage du ressenti vers le coach (EF-54, EF-60, RG-11 à RG-13). Fonctions pures, aucun accès base.
// C'est ici, côté serveur, que ce qui n'est pas partagé disparaît : la vue renvoyée ne contient jamais
// une valeur non partagée, et « non partagé » n'est jamais un nombre (RG-12).
import { globalMood, type CyclePhaseValue, type FeelingValues, type Level } from "@/lib/feeling";
import type { SharingState } from "@/lib/sharing";

export type CoachFeelingView =
  | { state: "non-partage" }
  | { state: "pas-de-reponse" }
  | {
      state: "partage";
      globalMood?: Level;
      detail?: FeelingValues;
      comment?: string;
      voiceKey?: string;
      cyclePhase?: CyclePhaseValue;
    };

// Les colonnes du ressenti dont ce filtre a besoin (un `Feeling` de la base convient).
export type FeelingRow = {
  fatigue: number;
  pain: number;
  stress: number;
  motivation: number;
  sleep: number;
  comment: string | null;
  voiceKey: string | null;
  cyclePhase: CyclePhaseValue | null;
};

export function isAnythingShared(sharing: SharingState): boolean {
  return sharing.globalMood || sharing.detail || sharing.comments || sharing.cycle;
}

export function coachViewOfFeeling(feeling: FeelingRow | null, sharing: SharingState): CoachFeelingView {
  // Rien de partagé : on ne regarde même pas le ressenti (qu'il existe ou non, la vue est la même).
  if (!isAnythingShared(sharing)) return { state: "non-partage" };
  if (!feeling) return { state: "pas-de-reponse" };

  const values: FeelingValues = {
    fatigue: feeling.fatigue as Level,
    pain: feeling.pain as Level,
    stress: feeling.stress as Level,
    motivation: feeling.motivation as Level,
    sleep: feeling.sleep as Level,
  };
  const view: Extract<CoachFeelingView, { state: "partage" }> = { state: "partage" };
  if (sharing.globalMood || sharing.detail) view.globalMood = globalMood(values);
  if (sharing.detail) view.detail = values;
  if (sharing.comments) {
    if (feeling.comment) view.comment = feeling.comment;
    if (feeling.voiceKey) view.voiceKey = feeling.voiceKey;
  }
  if (sharing.cycle && feeling.cyclePhase) view.cyclePhase = feeling.cyclePhase;
  return view;
}

// RG-13 : humeur globale arrondie de 2 ou moins, seulement si elle est partagée.
export function isLowForCoach(view: CoachFeelingView): boolean {
  return view.state === "partage" && view.globalMood !== undefined && view.globalMood <= 2;
}

// Bas partagés d'abord, puis le reste partagé, puis « non partagé ». Ordre stable dans chaque groupe :
// rien dans l'ordre ne dépend d'une valeur non partagée.
export function sortForCoach<T extends { view: CoachFeelingView }>(rows: readonly T[]): T[] {
  const rank = (view: CoachFeelingView) => (isLowForCoach(view) ? 0 : view.state === "non-partage" ? 2 : 1);
  return rows
    .map((row, index) => ({ row, index }))
    .sort((a, b) => rank(a.row.view) - rank(b.row.view) || a.index - b.index)
    .map(({ row }) => row);
}
