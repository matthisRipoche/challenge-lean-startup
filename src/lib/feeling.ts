// Règles pures du ressenti (EF-50 à EF-52, RG-10, RG-14). Aucun accès base ici.
import { z } from "zod";

export const CRITERIA = ["fatigue", "pain", "stress", "motivation", "sleep"] as const;
export type Criterion = (typeof CRITERIA)[number];
export type Level = 1 | 2 | 3 | 4 | 5;
export type FeelingValues = Record<Criterion, Level>;

export const LEVELS: readonly Level[] = [1, 2, 3, 4, 5];
export const COMMENT_MAX = 280;

export const CRITERION_LABELS: Record<Criterion, string> = {
  fatigue: "Fatigue",
  pain: "Douleur",
  stress: "Stress",
  motivation: "Motivation",
  sleep: "Sommeil",
};

// RG-10 : 5 = ça va bien pour tous les critères (donc 5 = « aucune douleur », « très calme »).
const FACE_WORDS: Record<Criterion, readonly [string, string, string, string, string]> = {
  fatigue: ["À plat", "Très fatigué", "Un peu fatigué", "Assez en forme", "En pleine forme"],
  pain: ["Très mal", "Mal", "Une gêne", "Presque rien", "Aucune douleur"],
  stress: ["Très tendu", "Tendu", "Moyen", "Calme", "Très calme"],
  motivation: ["Aucune", "Faible", "Moyenne", "Bonne", "À fond"],
  sleep: ["Très mal dormi", "Mal dormi", "Nuit moyenne", "Bien dormi", "Très bien dormi"],
};

// Mot court affiché à côté du critère (le même que celui lu par le lecteur d'écran).
export function faceWord(criterion: Criterion, value: Level): string {
  return FACE_WORDS[criterion][value - 1];
}

// Libellé lecteur d'écran (ENF-04), ex. « Fatigue : un peu fatigué ».
export function faceLabel(criterion: Criterion, value: Level): string {
  return `${CRITERION_LABELS[criterion]} : ${faceWord(criterion, value).toLowerCase()}`;
}

export const MOOD_WORDS: Record<Level, string> = {
  1: "Très bas",
  2: "Bas",
  3: "Moyen",
  4: "Plutôt bien",
  5: "Très bien",
};

export function moodLabel(value: Level): string {
  return `Humeur du jour : ${MOOD_WORDS[value].toLowerCase()}`;
}

// RG-14 : l'humeur globale est la moyenne des 5 critères, arrondie.
export function globalMood(values: FeelingValues): Level {
  const sum = CRITERIA.reduce((total, criterion) => total + values[criterion], 0);
  return Math.round(sum / CRITERIA.length) as Level;
}

export const CYCLE_PHASES = ["MENSTRUATION", "AFTER_MENSTRUATION", "OVULATION", "BEFORE_MENSTRUATION"] as const;
export type CyclePhaseValue = (typeof CYCLE_PHASES)[number];

export const CYCLE_PHASE_LABELS: Record<CyclePhaseValue, string> = {
  MENSTRUATION: "Règles",
  AFTER_MENSTRUATION: "Après les règles",
  OVULATION: "Ovulation",
  BEFORE_MENSTRUATION: "Avant les règles",
};

const level = z.coerce.number().int().min(1).max(5);

export const feelingSchema = z.object({
  fatigue: level,
  pain: level,
  stress: level,
  motivation: level,
  sleep: level,
  comment: z.string().trim().max(COMMENT_MAX, `Ton mot fait ${COMMENT_MAX} caractères au maximum.`).optional(),
  cyclePhase: z.enum(CYCLE_PHASES).optional(),
});
export type FeelingInput = z.infer<typeof feelingSchema>;

// Textes d'affichage d'une séance.
export function sessionTitle(session: { type: "MATCH" | "TRAINING"; opponent: string | null }): string {
  if (session.type === "TRAINING") return "Entraînement";
  return session.opponent ? `Match contre ${session.opponent}` : "Match";
}

const dayFormat = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" });
const hourFormat = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
const ymdFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" });

// « Aujourd'hui · 19h30 », « samedi 12 décembre · 15h ».
export function sessionWhen(date: Date, now: Date): string {
  const [h, m] = hourFormat.format(date).split(":");
  const hour = m === "00" ? `${Number(h)}h` : `${Number(h)}h${m}`;
  const day = ymdFormat.format(date) === ymdFormat.format(now) ? "Aujourd'hui" : dayFormat.format(date);
  return `${day} · ${hour}`;
}

// Le jour d'un ressenti, « AAAA-MM-JJ » à Paris.
export function parisDay(date: Date): string {
  return ymdFormat.format(date);
}

const weekdayFormat = new Intl.DateTimeFormat("fr-FR", { weekday: "narrow", timeZone: "UTC" });

// Les `count` derniers jours à Paris, du plus ancien à aujourd'hui, avec l'initiale du jour.
export function lastDays(now: Date, count: number): { day: string; letter: string }[] {
  const noon = new Date(`${parisDay(now)}T12:00:00Z`).getTime();
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(noon - (count - 1 - i) * 24 * 60 * 60 * 1000);
    return { day: date.toISOString().slice(0, 10), letter: weekdayFormat.format(date).toUpperCase() };
  });
}
