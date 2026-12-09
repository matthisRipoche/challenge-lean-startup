import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { THEME_LABELS, type Card } from "@/lib/knowledge-cards";

// Ligne de fiche conseil : liste, page Ressources, suggestions. L'URL ne contient que le slug.
export function CardLink({ card }: { card: Card }) {
  return (
    <Link href={`/conseils/${card.slug}`} className="flex min-h-11 items-center justify-between gap-3 rounded-[14px] py-1">
      <span className="flex flex-col gap-0.5">
        <span className="text-xs leading-4 font-semibold tracking-[0.04em] text-muted-foreground uppercase">{THEME_LABELS[card.theme]}</span>
        <span className="font-semibold">{card.title}</span>
        <span className="text-sm leading-[21px] text-muted-foreground">{card.summary}</span>
      </span>
      <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
    </Link>
  );
}
