import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { CardSection } from "@/components/ui/card-section";
import { getCard, KNOWLEDGE_CARDS, THEME_LABELS } from "@/lib/knowledge-cards";

export function generateStaticParams() {
  return KNOWLEDGE_CARDS.map((card) => ({ slug: card.slug }));
}

// EF-70, EF-72 : une fiche. L'URL ne contient que le slug, jamais une valeur de ressenti.
export default function CardPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense>
      <Card params={params} />
    </Suspense>
  );
}

async function Card({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const card = getCard(slug);
  if (!card) notFound();

  return (
    <AppShell back={{ href: "/conseils", label: "Conseils" }}>
      <div className="flex flex-col gap-2">
        <span className="text-xs leading-4 font-semibold tracking-[0.04em] text-muted-foreground uppercase">{THEME_LABELS[card.theme]}</span>
        <h1>{card.title}</h1>
        {!card.reviewed && (
          <span aria-label="Texte provisoire, à relire" className="w-fit rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">
            Texte provisoire, à relire
          </span>
        )}
      </div>
      <CardSection>
        {card.body.map((paragraph) => (
          <p key={paragraph} className="text-[15px] leading-[22px]">
            {paragraph}
          </p>
        ))}
      </CardSection>
    </AppShell>
  );
}
