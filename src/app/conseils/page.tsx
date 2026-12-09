import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { getCycleEnabled, getMyFeelings } from "@/lib/feeling-data";
import { parisDay } from "@/lib/feeling";
import { KNOWLEDGE_CARDS, suggestCards } from "@/lib/knowledge-cards";
import { getSessionUser } from "@/lib/session";

import { CardList } from "./card-list";

// Fiches conseils (EF-70), ouvertes à tous les profils.
export default function ConseilsPage() {
  const cards = KNOWLEDGE_CARDS.map(({ slug, title, theme }) => ({ slug, title, theme }));
  return (
    <AppShell>
      <div className="flex flex-col gap-1">
        <h1>
          Tes <span className="accent">conseils</span>
        </h1>
        <p className="text-sm leading-[21px] text-muted-foreground">Des idées pour t&apos;entraîner, pas des avis médicaux.</p>
      </div>
      <Suspense>
        <ForToday />
      </Suspense>
      <CardList cards={cards} />
      <Link href="/ressources" className="flex min-h-11 items-center justify-center text-center text-sm font-semibold text-link">
        Un coup dur ? Parles-en. 3114, gratuit, 24 h/24.
      </Link>
    </AppShell>
  );
}

// EF-71 : la fiche proposée d'après le ressenti du jour du joueur connecté (RG-16). Rien dans l'URL.
async function ForToday() {
  await connection();
  const user = await getSessionUser();
  if (user?.role !== "PLAYER") return null;
  const [feelings, cycleEnabled] = await Promise.all([getMyFeelings(user.id), getCycleEnabled(user.id)]);
  const today = feelings.find((f) => f.day === parisDay(new Date()));
  const [card] = today ? suggestCards(today, cycleEnabled) : [];
  if (!card) return null;

  return (
    <section aria-label="Pour toi aujourd'hui" className="flex flex-col items-start gap-2 rounded-2xl bg-linear-135 from-[#5a1fd1] to-[#7f3cee] p-4 text-white">
      <span className="text-xs font-semibold tracking-[0.05em] text-secondary uppercase">Pour toi aujourd&apos;hui</span>
      <span className="text-base font-semibold">{card.summary}</span>
      <Link href={`/conseils/${card.slug}`} className="flex min-h-11 items-center rounded-full bg-white px-4 text-sm font-semibold text-[#5a1fd1]">
        Lire : {card.title}
      </Link>
    </section>
  );
}
