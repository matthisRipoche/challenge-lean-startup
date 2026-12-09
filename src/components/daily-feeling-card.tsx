import { ChevronRight } from "lucide-react";
import Link from "next/link";

import { FeelingFace } from "@/components/feeling-face";
import { getMyFeelings, getPseudonymId } from "@/lib/feeling-data";
import { globalMood, moodLabel, parisDay } from "@/lib/feeling";

// EF-50 : le ressenti du jour. Lu pour le joueur connecté seulement : rien n'en est montré au coach ni à l'équipe.
export async function DailyFeelingCard({ userId }: { userId: string }) {
  const consented = (await getPseudonymId(userId)) !== null;
  const done = consented ? (await getMyFeelings(userId)).find((f) => f.day === parisDay(new Date())) : undefined;
  const mood = done ? globalMood(done) : null;

  if (mood) {
    return (
      <Link href="/ressenti" className="flex items-center gap-3.5 rounded-2xl bg-card p-4">
        <span role="img" aria-label={moodLabel(mood)} className="flex size-12 shrink-0 items-center justify-center">
          <FeelingFace level={mood} className="size-11" />
        </span>
        <span className="flex grow flex-col">
          <span className="text-[17px] leading-[23px] font-semibold">Ressenti du jour noté</span>
          <span className="text-[13px] text-muted-foreground">Modifier</span>
        </span>
        <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
      </Link>
    );
  }
  return (
    <Link href={consented ? "/ressenti" : "/consentement-ressenti"} className="flex items-center gap-3 rounded-2xl bg-linear-135 from-[#5a1fd1] to-[#7f3cee] p-4 text-white">
      <span className="flex grow flex-col items-start gap-1.5">
        <span className="rounded-full bg-black/25 px-2.5 py-1 text-[11px] font-semibold">{consented ? "Aujourd'hui · 30 s" : "Active ton suivi du ressenti"}</span>
        <span className="text-xl leading-7 font-bold">Comment tu te sens ?</span>
      </span>
      <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
        <ChevronRight className="size-6" />
      </span>
    </Link>
  );
}
