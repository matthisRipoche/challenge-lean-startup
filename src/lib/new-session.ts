// Création d'une séance par le coach. Règles pures : pas d'accès base ici.
// Le coach saisit l'heure de Paris ; on la convertit en instant UTC.

export const OPPONENT_MAX = 60;
export const PLACE_MAX = 80;

export type NewSessionInput = {
  type: "MATCH" | "TRAINING";
  date: string; // AAAA-MM-JJ
  time: string; // HH:MM
  opponent: string;
  venue: string; // "home" | "away"
  place?: string; // gymnase, facultatif
};

export type NewSessionData = { type: "MATCH" | "TRAINING"; date: Date; opponent: string | null; home: boolean | null; place?: string };
export type NewSessionValidation = { ok: true; data: NewSessionData } | { ok: false; error: string };
export type NewSessionFormState = { message: string; values: Record<string, string> } | undefined;

const parisParts = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Paris",
  hourCycle: "h23",
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
});

// Décalage de Paris par rapport à UTC, en millisecondes, à l'instant donné.
function parisOffset(instant: number): number {
  const p = Object.fromEntries(parisParts.formatToParts(new Date(instant)).map((x) => [x.type, Number(x.value)]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(instant / 60000) * 60000;
}

// « 2026-12-10 » et « 19:30 » à Paris → instant. null si la date ou l'heure n'existe pas.
export function parisToDate(date: string, time: string): Date | null {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const t = /^(\d{2}):(\d{2})$/.exec(time);
  if (!d || !t) return null;
  const [y, mo, da, h, mi] = [...d.slice(1), ...t.slice(1)].map(Number);
  if (h > 23 || mi > 59) return null;
  const wall = Date.UTC(y, mo - 1, da, h, mi);
  const check = new Date(wall);
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== da) return null;
  let instant = wall - parisOffset(wall);
  instant = wall - parisOffset(instant);
  return new Date(instant);
}

const PAST_DAYS = 30;
const FUTURE_DAYS = 365;

// Match : adversaire obligatoire, domicile ou extérieur. Entraînement : ni l'un ni l'autre.
// Date de 30 jours dans le passé (pour saisir un match récent) à un an dans le futur.
export function validateNewSession(input: NewSessionInput, now: Date): NewSessionValidation {
  if (input.type !== "MATCH" && input.type !== "TRAINING") return { ok: false, error: "Choisis match ou entraînement." };
  const date = parisToDate(input.date, input.time);
  if (!date) return { ok: false, error: "Choisis une date et une heure." };
  if (date.getTime() < now.getTime() - PAST_DAYS * 86400000) return { ok: false, error: "Cette date est trop ancienne." };
  if (date.getTime() > now.getTime() + FUTURE_DAYS * 86400000) return { ok: false, error: "Cette date est trop lointaine." };
  const place = (input.place ?? "").trim();
  if (place.length > PLACE_MAX) return { ok: false, error: `Le nom du gymnase est trop long (${PLACE_MAX} caractères au plus).` };
  const where = place ? { place } : {};
  if (input.type === "TRAINING") return { ok: true, data: { type: "TRAINING", date, opponent: null, home: null, ...where } };
  const opponent = input.opponent.trim();
  if (opponent === "") return { ok: false, error: "Indique l'adversaire." };
  if (opponent.length > OPPONENT_MAX) return { ok: false, error: `Le nom de l'adversaire est trop long (${OPPONENT_MAX} caractères au plus).` };
  if (input.venue !== "home" && input.venue !== "away") return { ok: false, error: "Choisis domicile ou extérieur." };
  return { ok: true, data: { type: "MATCH", date, opponent, home: input.venue === "home", ...where } };
}
