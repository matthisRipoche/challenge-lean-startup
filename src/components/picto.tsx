// Pictogrammes de la maquette (dessinés par l'équipe design), teintés par la couleur du texte. Décoratifs :
// le libellé est porté par le parent.
export type PictoName = "accueil" | "agenda" | "conseils" | "courbe" | "equipe" | "sifflet" | "stats";

export function Picto({ name, className = "size-5" }: { name: PictoName; className?: string }) {
  const mask = `url(/pictos/${name}.svg) center / contain no-repeat`;
  return <span aria-hidden className={`inline-block shrink-0 bg-current ${className}`} style={{ mask, WebkitMask: mask }} />;
}
