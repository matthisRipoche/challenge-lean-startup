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

// Filtre du calendrier (EF-10) : seule une de mes équipes compte, sinon « Toutes » (null).
export function parseTeamFilter(value: string | string[] | undefined, teamIds: readonly string[]): string | null {
  const first = Array.isArray(value) ? value[0] : value;
  return first && teamIds.includes(first) ? first : null;
}

export function calendarHref(day: string | null, teamId: string | null): string {
  const params = new URLSearchParams();
  if (day) params.set("jour", day);
  if (teamId) params.set("equipe", teamId);
  const query = params.toString();
  return query ? `/calendrier?${query}` : "/calendrier";
}
