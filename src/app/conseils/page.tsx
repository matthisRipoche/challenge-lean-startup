import Link from "next/link";

import { AppShell } from "@/components/app-shell";
import { CardLink } from "@/components/card-link";
import { CardSection } from "@/components/ui/card-section";
import { KNOWLEDGE_CARDS, THEME_LABELS, type CardTheme } from "@/lib/knowledge-cards";

// Fiches conseils (EF-70), groupées par thème. Page statique, ouverte à tous les profils.
export default function ConseilsPage() {
  const themes = Object.keys(THEME_LABELS) as CardTheme[];
  return (
    <AppShell>
      <div className="flex flex-col gap-1.5">
        <h1>
          Tes <span className="accent">conseils</span>
        </h1>
        <p className="text-sm leading-[21px] text-muted-foreground">Des idées pour t&apos;entraîner, pas des avis médicaux.</p>
      </div>
      {themes.map((theme) => {
        const cards = KNOWLEDGE_CARDS.filter((card) => card.theme === theme);
        if (cards.length === 0) return null;
        return (
          <CardSection key={theme} aria-label={THEME_LABELS[theme]}>
            {cards.map((card) => (
              <CardLink key={card.slug} card={card} />
            ))}
          </CardSection>
        );
      })}
      <Link href="/ressources" className="flex min-h-11 items-center justify-center text-sm font-semibold text-link">
        Un coup dur ? Parles-en. 3114, gratuit, 24 h/24.
      </Link>
    </AppShell>
  );
}
