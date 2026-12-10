import { ChevronRight } from "lucide-react";
import Link from "next/link";

import { getMyFeelings, getPseudonymId } from "@/lib/feeling-data";
import { parisDay } from "@/lib/feeling";

// EF-50 : le ressenti du jour. Lu pour le joueur connecté seulement : rien n'en est montré au coach ni à l'équipe.
export async function DailyFeelingCard({ userId }: { userId: string }) {
  const consented = (await getPseudonymId(userId)) !== null;
  const done = consented ? (await getMyFeelings(userId)).find((f) => f.day === parisDay(new Date())) : undefined;
  // Même bouton avant et après la saisie (maquette) : seuls les mots changent.
  const tag = done ? "Noté aujourd'hui" : consented ? "Aujourd'hui · 30 s" : "Active ton suivi du ressenti";

  return (
    <Link data-track="ressenti-ouvrir" href={consented ? "/ressenti" : "/consentement-ressenti"} className="flex items-center gap-3.5 rounded-2xl bg-linear-135 from-[#5a1fd1] to-[#7f3cee] p-4 text-white outline-none focus-visible:ring-3 focus-visible:ring-ring">
      <span className="flex grow flex-col items-start gap-1">
        <span className="rounded-full bg-[#171717]/25 px-2.5 py-1 text-[11px] leading-[14px] font-semibold">{tag}</span>
        <span className="text-xl leading-[26px] font-bold">{done ? "Modifier mon ressenti" : "Comment tu te sens ?"}</span>
      </span>
      <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
        <ChevronRight className="size-5" />
      </span>
    </Link>
  );
}
