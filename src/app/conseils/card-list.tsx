"use client";

import Link from "next/link";
import { Apple, Brain, ChevronRight, Droplet, Flame, HeartPulse, Moon, Wind } from "lucide-react";
import { useState } from "react";

import { THEME_LABELS, type CardTheme } from "@/lib/knowledge-cards";

const ICONS: Record<CardTheme, typeof Moon> = {
  sommeil: Moon,
  stress: Wind,
  motivation: Flame,
  recuperation: HeartPulse,
  nutrition: Apple,
  mental: Brain,
  cycle: Droplet,
};

type Item = { slug: string; title: string; theme: CardTheme };

// Filtre gardé en mémoire de la page : le thème choisi n'apparaît pas dans l'URL.
export function CardList({ cards }: { cards: Item[] }) {
  const [theme, setTheme] = useState<CardTheme | null>(null);
  const themes = (Object.keys(THEME_LABELS) as CardTheme[]).filter((t) => cards.some((c) => c.theme === t));
  const shown = theme ? cards.filter((c) => c.theme === theme) : cards;

  return (
    <>
      <div role="group" aria-label="Thèmes" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {[null, ...themes].map((t) => (
          <button
            key={t ?? "tous"}
            type="button"
            aria-pressed={theme === t}
            onClick={() => setTheme(t)}
            className="h-11 shrink-0 rounded-full border-[1.5px] border-border bg-card px-4 text-[13px] font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:font-semibold aria-pressed:text-primary"
          >
            {t ? THEME_LABELS[t] : "Tous"}
          </button>
        ))}
      </div>
      <ul className="flex flex-col divide-y divide-border rounded-2xl bg-card px-4 py-1">
        {shown.map((card) => {
          const Icon = ICONS[card.theme];
          return (
            <li key={card.slug}>
              <Link href={`/conseils/${card.slug}`} className="flex min-h-16 items-center gap-3 py-2">
                <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="size-5" />
                </span>
                <span className="flex grow flex-col">
                  <span className="text-[15px] leading-5 font-semibold">{card.title}</span>
                  <span className="text-xs text-muted-foreground">{THEME_LABELS[card.theme]}</span>
                </span>
                <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
