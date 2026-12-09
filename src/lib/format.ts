// Accorde un nom au nombre, en français : 0 et 1 au singulier.
export function pluralize(count: number, singular: string, plural = `${singular}s`) {
  return `${count} ${count > 1 ? plural : singular}`;
}

const parisDay = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" });
const parisDayShort = new Intl.DateTimeFormat("fr-FR", { day: "numeric", timeZone: "Europe/Paris" });
const parisDayMonth = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" });
const parisHour = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
const parisYmd = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" });

// « jeudi 10 décembre ».
export function dayLabel(date: Date): string {
  return parisDay.format(date);
}

// « 19h » ou « 19h30 ».
export function hourLabel(date: Date): string {
  const [h, m] = parisHour.format(date).split(":");
  return m === "00" ? `${Number(h)}h` : `${Number(h)}h${m}`;
}

// Même jour à Paris ?
export function isSameDay(a: Date, b: Date): boolean {
  return parisYmd.format(a) === parisYmd.format(b);
}

// « 7 au 13 décembre » (ou « 28 décembre au 3 janvier » à cheval sur deux mois). `end` est inclus.
export function weekRangeLabel(start: Date, endInclusive: Date): string {
  const sameMonth = parisDayMonth.format(start).split(" ")[1] === parisDayMonth.format(endInclusive).split(" ")[1];
  return sameMonth
    ? `${parisDayShort.format(start)} au ${parisDayMonth.format(endInclusive)}`
    : `${parisDayMonth.format(start)} au ${parisDayMonth.format(endInclusive)}`;
}

// « posté le 9 décembre » (jour à Paris).
export function messageDateLabel(date: Date): string {
  return `posté le ${parisDayMonth.format(date)}`;
}
