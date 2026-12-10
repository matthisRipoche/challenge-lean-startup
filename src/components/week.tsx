import { CRITERIA, CRITERION_LABELS, faceWord, MOOD_WORDS, type FeelingValues, type Level } from "@/lib/feeling";

// Les 7 derniers jours d'un ressenti, en couleurs. La couleur n'est jamais seule : chaque case a son texte lu.
export type WeekDay = { letter: string; day: string; values?: FeelingValues };

export const levelColor = (level: Level) => (level >= 4 ? "bg-secondary" : level === 3 ? "bg-muted" : "bg-destructive-bright");

// Une barre par jour, plus haute quand ça va mieux. Jour sans réponse : un simple trait.
export function WeekBars({ days, criterion }: { days: WeekDay[]; criterion: keyof FeelingValues }) {
  return (
    <ul className="flex h-20 items-end gap-1.5">
      {days.map(({ day, letter, values }) => (
        <li
          key={day}
          role="img"
          aria-label={`${day} : ${values ? faceWord(criterion, values[criterion]) : "pas de réponse"}`}
          className="flex h-full flex-1 flex-col items-center justify-end gap-1"
        >
          <span
            className={`w-full rounded-md ${values ? levelColor(values[criterion]) : "bg-muted"}`}
            style={{ height: values ? `${values[criterion] * 20 - 8}%` : "3px" }}
          />
          <span aria-hidden className="text-[10px] text-muted-foreground">{letter}</span>
        </li>
      ))}
    </ul>
  );
}

export function WeekGrid({ days }: { days: WeekDay[] }) {
  return (
    <div className="flex flex-col gap-2">
      <table className="w-full border-separate border-spacing-y-1.5 text-center text-xs">
        <thead>
          <tr>
            <th aria-label="Critère" />
            {days.map((d) => (
              <th key={d.day} className="font-medium text-muted-foreground">{d.letter}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {CRITERIA.map((criterion) => (
            <tr key={criterion}>
              <th scope="row" className="text-left font-semibold">{CRITERION_LABELS[criterion]}</th>
              {days.map(({ day, values }) => (
                <td key={day}>
                  <span
                    role="img"
                    aria-label={values ? faceWord(criterion, values[criterion]) : "pas de réponse"}
                    className={`mx-auto block size-[22px] rounded-[7px] ${values ? levelColor(values[criterion]) : "border-[1.5px] border-dashed border-input"}`}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p aria-hidden className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
        {[
          ["bg-secondary", "En forme"],
          ["bg-muted", "Moyen"],
          ["bg-destructive-bright", "Bas"],
        ].map(([color, label]) => (
          <span key={label} className="flex items-center gap-1">
            <span className={`size-2.5 rounded-full ${color}`} />
            {label}
          </span>
        ))}
      </p>
    </div>
  );
}

// L'humeur globale jour par jour, telle que le coach a le droit de la voir.
export function MoodBars({ days }: { days: { day: string; letter: string; mood?: Level }[] }) {
  return (
    <ul className="flex h-24 items-end gap-1.5">
      {days.map(({ day, letter, mood }) => (
        <li key={day} role="img" aria-label={`${day} : ${mood ? MOOD_WORDS[mood] : "rien à voir"}`} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
          <span className={`w-full rounded-md ${mood ? levelColor(mood) : "bg-muted"}`} style={{ height: mood ? `${mood * 20 - 8}%` : "3px" }} />
          <span aria-hidden className="text-[10px] text-muted-foreground">{letter}</span>
        </li>
      ))}
    </ul>
  );
}
