import type { Level } from "@/lib/feeling";

const FILLS: Record<Level, string> = { 1: "fill-face-1", 2: "fill-face-2", 3: "fill-face-3", 4: "fill-face-4", 5: "fill-face-5" };
const MOUTHS: Record<Level, string> = {
  1: "M10 22 Q16 15.5 22 22",
  2: "M11 21 Q16 18 21 21",
  3: "M11 20 L21 20",
  4: "M11 19 Q16 22.5 21 19",
  5: "M10 18 Q16 25 22 18",
};

// Visage de 1 à 5 : la couleur et la bouche changent, jamais la couleur seule. Décoratif (le libellé est porté par le parent).
export function FeelingFace({ level, className = "size-8" }: { level: Level; className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={className}>
      <circle cx="16" cy="16" r="14" className={`${FILLS[level]} stroke-foreground`} strokeWidth="1.6" />
      <circle cx="11.5" cy="13" r="1.7" className="fill-foreground" />
      <circle cx="20.5" cy="13" r="1.7" className="fill-foreground" />
      <path d={MOUTHS[level]} fill="none" className="stroke-foreground" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
