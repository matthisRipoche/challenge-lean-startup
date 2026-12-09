// Présences aux séances (EF-10, EF-11, EF-12, RG-21). Règles pures : pas d'accès base ici.
// Pas de réponse n'est jamais « absent » : c'est un état à part.

export type AttendanceAnswer = "PRESENT" | "ABSENT";
export type AttendanceRowStatus = AttendanceAnswer | "NO_ANSWER";

export const ATTENDANCE_LABELS: Record<AttendanceRowStatus, string> = {
  PRESENT: "Présent",
  ABSENT: "Absent",
  NO_ANSWER: "Pas de réponse",
};

// RG-21 : on répond tant que la séance n'a pas commencé. Pile à l'heure, c'est fermé.
export function canAnswerAttendance(sessionDate: Date, now: Date): boolean {
  return sessionDate.getTime() > now.getTime();
}

export function summarizeAttendance(
  players: readonly { id: string }[],
  answers: readonly { playerId: string; status: AttendanceAnswer }[],
): {
  present: number;
  absent: number;
  noAnswer: number;
  rows: { playerId: string; status: AttendanceRowStatus }[];
} {
  const byPlayer = new Map(answers.map((a) => [a.playerId, a.status]));
  const rows = players.map((p) => ({ playerId: p.id, status: (byPlayer.get(p.id) ?? "NO_ANSWER") as AttendanceRowStatus }));
  return {
    present: rows.filter((r) => r.status === "PRESENT").length,
    absent: rows.filter((r) => r.status === "ABSENT").length,
    noAnswer: rows.filter((r) => r.status === "NO_ANSWER").length,
    rows,
  };
}

const PARIS = "Europe/Paris";
const partsFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: PARIS,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

function parisParts(instant: number) {
  const p = Object.fromEntries(partsFormat.formatToParts(new Date(instant)).map((x) => [x.type, Number(x.value)]));
  return { y: p.year, m: p.month, d: p.day, h: p.hour, min: p.minute, s: p.second };
}

// Décalage de Paris par rapport à UTC à cet instant, en ms.
function parisOffset(instant: number): number {
  const p = parisParts(instant);
  return Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s) - Math.floor(instant / 1000) * 1000;
}

// Minuit à Paris du jour (y, m, d), en instant.
function parisMidnight(y: number, m: number, d: number): Date {
  const guess = Date.UTC(y, m - 1, d);
  return new Date(guess - parisOffset(guess - parisOffset(guess)));
}

// Semaine du lundi 00:00 (inclus) au lundi suivant 00:00 (exclu), à Paris. `offset` décale en semaines.
export function weekBounds(now: Date, offset = 0): { start: Date; end: Date } {
  const p = parisParts(now.getTime());
  const dow = (new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay() + 6) % 7; // lundi = 0
  const monday = Date.UTC(p.y, p.m - 1, p.d - dow + offset * 7);
  const next = Date.UTC(p.y, p.m - 1, p.d - dow + offset * 7 + 7);
  const a = new Date(monday);
  const b = new Date(next);
  return {
    start: parisMidnight(a.getUTCFullYear(), a.getUTCMonth() + 1, a.getUTCDate()),
    end: parisMidnight(b.getUTCFullYear(), b.getUTCMonth() + 1, b.getUTCDate()),
  };
}

// Filtre du calendrier (EF-10) : seule une de mes équipes compte, sinon « Toutes » (null).
export function parseTeamFilter(value: string | string[] | undefined, teamIds: readonly string[]): string | null {
  const first = Array.isArray(value) ? value[0] : value;
  return first && teamIds.includes(first) ? first : null;
}

export function calendarHref(offset: number, teamId: string | null): string {
  const params = new URLSearchParams();
  if (offset !== 0) params.set("semaine", String(offset));
  if (teamId) params.set("equipe", teamId);
  const query = params.toString();
  return query ? `/calendrier?${query}` : "/calendrier";
}
