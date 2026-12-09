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
// `line` : au trait, pour la saisie ; `selected` : au trait blanc, sur la tuile violette.
export function FeelingFace({ level, className = "size-8", variant = "color" }: { level: Level; className?: string; variant?: "color" | "line" | "selected" }) {
  const white = variant === "selected";
  const fill = variant === "color" ? FILLS[level] : "fill-none";
  const stroke = white ? "stroke-primary-foreground" : "stroke-foreground";
  const dot = white ? "fill-primary-foreground" : "fill-foreground";
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={className}>
      <circle cx="16" cy="16" r="14" className={`${fill} ${stroke}`} strokeWidth="1.6" />
      <circle cx="11.5" cy="13" r="1.7" className={dot} />
      <circle cx="20.5" cy="13" r="1.7" className={dot} />
      <path d={MOUTHS[level]} fill="none" className={stroke} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
