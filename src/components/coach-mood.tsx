import { FeelingFace } from "@/components/feeling-face";
import { MOOD_WORDS, type Level } from "@/lib/feeling";
import type { CoachFeelingView } from "@/lib/feeling-sharing";

// Ce que le coach voit de l'humeur d'un joueur : un visage, ou une pastille « non partagé ».
// Ne reçoit que la vue déjà filtrée côté serveur.
export function CoachMood({ view, size = "size-[30px]" }: { view: CoachFeelingView; size?: string }) {
  if (view.state === "partage" && view.globalMood !== undefined) {
    return (
      <span role="img" aria-label={`Humeur : ${MOOD_WORDS[view.globalMood as Level].toLowerCase()}`} className="shrink-0">
        <FeelingFace level={view.globalMood} className={size} />
      </span>
    );
  }
  const text = view.state === "non-partage" ? "Non partagé" : view.state === "pas-de-reponse" ? "Pas de réponse" : "Humeur non partagée";
  return <span className="shrink-0 rounded-[10px] bg-muted px-2.5 py-1 text-xs leading-4 text-muted-foreground">{text}</span>;
}
