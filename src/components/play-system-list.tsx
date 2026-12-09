import Link from "next/link";
import { ChevronRight, FileText, Plus } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import type { PlaySystemView } from "@/lib/play-systems-data";

// EF-64, EF-65 : les systèmes de jeu d'un match. Le coach ajoute, toute l'équipe lit.
export function PlaySystemList({ systems, sessionId, canAdd }: { systems: PlaySystemView[]; sessionId: string; canAdd: boolean }) {
  return (
    <section aria-labelledby="systemes" className="flex flex-col gap-2">
      <h2 id="systemes" className="text-[13px] leading-[18px] font-semibold tracking-[0.04em] text-muted-foreground uppercase">
        Système de jeu
      </h2>
      {systems.length === 0 && !canAdd && <p className="text-sm text-muted-foreground">Pas encore de système pour ce match.</p>}
      {systems.map((system) => (
        <Link key={system.id} href={`/systemes/${system.id}`} className="flex min-h-11 items-center gap-3 rounded-[20px] bg-card p-3">
          {system.contentType === "application/pdf" ? (
            <span aria-hidden className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
              <FileText className="size-7" />
            </span>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- fichier privé servi par redirection signée
            <img src={`/systemes/${system.id}/fichier`} alt={`Schéma : ${system.title}`} className="size-16 shrink-0 rounded-xl bg-muted object-cover" />
          )}
          <span className="grow font-semibold">{system.title}</span>
          <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
        </Link>
      ))}
      {canAdd && (
        <Link href={`/systemes/nouveau/${sessionId}`} className={buttonVariants({ variant: "outline", size: "lg", className: "border-input" })}>
          <Plus aria-hidden data-icon="inline-start" />
          Ajouter un système
        </Link>
      )}
    </section>
  );
}
