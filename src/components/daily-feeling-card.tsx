import { ChevronRight, Smile } from "lucide-react";
import Link from "next/link";

import { FeelingFace } from "@/components/feeling-face";
import { getMyFeelings, getPseudonymId } from "@/lib/feeling-data";
import { globalMood, moodLabel, parisDay } from "@/lib/feeling";

// EF-50 : le ressenti du jour. Lu pour le joueur connecté seulement : rien n'en est montré au coach ni à l'équipe.
export async function DailyFeelingCard({ userId }: { userId: string }) {
  const consented = (await getPseudonymId(userId)) !== null;
  const done = consented ? (await getMyFeelings(userId)).find((f) => f.day === parisDay(new Date())) : undefined;
  const mood = done ? globalMood(done) : null;

  return (
    <Link
      href={consented ? "/ressenti" : "/consentement-ressenti"}
      className={`flex items-center gap-3.5 rounded-2xl p-4 ${done ? "bg-card text-card-foreground" : "bg-linear-135 from-[#5a1fd1] to-[#7f3cee] text-white"}`}
    >
      {mood ? (
        <span role="img" aria-label={moodLabel(mood)} className="flex size-[52px] shrink-0 items-center justify-center">
          <FeelingFace level={mood} className="size-11" />
        </span>
      ) : (
        <span aria-hidden className="flex size-[52px] shrink-0 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
          <Smile className="size-[30px]" />
        </span>
      )}
      <span className="flex grow flex-col gap-0.5">
        <span className="text-[17px] leading-[23px] font-semibold">{done ? "Ressenti du jour noté" : "Comment tu te sens ?"}</span>
        <span className="text-[13px] leading-[18px] opacity-90">
          {done ? "Modifier" : consented ? "Aujourd'hui · 30 s" : "Active ton suivi du ressenti"}
        </span>
      </span>
      <ChevronRight aria-hidden className="size-5 shrink-0" />
    </Link>
  );
}
