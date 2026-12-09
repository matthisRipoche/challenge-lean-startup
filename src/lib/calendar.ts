// Vue mois du calendrier (EF-10). Règles pures : un jour est une chaîne « AAAA-MM-JJ », à l'heure de Paris.
import { parisToDate } from "@/lib/new-session";

const parisYmd = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" });
const monthName = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });

// Mois affichables avant et après le mois en cours.
const MONTHS_AROUND = 12;

export function dayKey(date: Date): string {
  return parisYmd.format(date);
}

// Le jour demandé dans l'URL, s'il existe et reste à moins d'un an. Sinon aujourd'hui.
export function parseDay(value: string | string[] | undefined, today: string): string {
  const day = Array.isArray(value) ? value[0] : value;
  if (!day || !parisToDate(day, "12:00")) return today;
  const months = (key: string) => Number(key.slice(0, 4)) * 12 + Number(key.slice(5, 7));
  return Math.abs(months(day) - months(today)) <= MONTHS_AROUND ? day : today;
}

export type MonthCell = { day: string; n: number; inMonth: boolean };

// Le mois qui contient `selected` : semaines complètes du lundi au dimanche, et bornes du mois en instants.
export function monthView(selected: string, today: string) {
  const [y, m] = selected.split("-").map(Number);
  const utc = (month: number, d: number) => new Date(Date.UTC(y, month, d));
  const key = (date: Date) => date.toISOString().slice(0, 10);
  const first = utc(m - 1, 1);
  const lead = (first.getUTCDay() + 6) % 7; // lundi = 0
  const length = utc(m, 0).getUTCDate();
  const cells: MonthCell[] = Array.from({ length: Math.ceil((lead + length) / 7) * 7 }, (_, i) => {
    const date = utc(m - 1, 1 - lead + i);
    return { day: key(date), n: date.getUTCDate(), inMonth: date.getUTCMonth() === first.getUTCMonth() };
  });
  // En changeant de mois, on arrive sur aujourd'hui si c'est le mois en cours, sinon sur le 1er.
  const landing = (date: Date) => (key(date).slice(0, 7) === today.slice(0, 7) ? today : key(date));
  const label = monthName.format(first);
  return {
    label: label[0].toUpperCase() + label.slice(1),
    cells,
    range: { start: parisToDate(key(first), "00:00")!, end: parisToDate(key(utc(m, 1)), "00:00")! },
    previous: landing(utc(m - 2, 1)),
    next: landing(utc(m, 1)),
  };
}

const dayNumber = new Intl.DateTimeFormat("fr-FR", { day: "numeric", timeZone: "UTC" });
const dayAndMonth = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" });

// La semaine (lundi au dimanche) qui contient `selected` : agenda du coach.
export function weekView(selected: string) {
  const noon = new Date(`${selected}T12:00:00Z`);
  const shift = (days: number) => new Date(noon.getTime() + days * 86_400_000);
  const lead = (noon.getUTCDay() + 6) % 7; // lundi = 0
  const monday = shift(-lead);
  const sunday = shift(6 - lead);
  const first = monday.getUTCMonth() === sunday.getUTCMonth() ? dayNumber.format(monday) : dayAndMonth.format(monday);
  const key = (date: Date) => date.toISOString().slice(0, 10);
  return {
    label: `Semaine du ${first} au ${dayAndMonth.format(sunday)}`,
    range: { start: parisToDate(key(monday), "00:00")!, end: parisToDate(key(shift(7 - lead)), "00:00")! },
    previous: key(shift(-7)),
    next: key(shift(7)),
  };
}
