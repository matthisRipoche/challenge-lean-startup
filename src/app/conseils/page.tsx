import Link from "next/link";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { ForTodayCard } from "@/components/for-today-card";
import { KNOWLEDGE_CARDS } from "@/lib/knowledge-cards";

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
        <ForTodayCard />
      </Suspense>
      <CardList cards={cards} />
      <Link href="/ressources" className="flex min-h-11 items-center justify-center text-center text-sm font-semibold text-link">
        Un coup dur ? Parles-en. 3114, gratuit, 24 h/24.
      </Link>
    </AppShell>
  );
}
