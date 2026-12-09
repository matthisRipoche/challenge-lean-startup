import { CircleAlert } from "lucide-react";

// Message d'erreur global d'un formulaire : texte lisible, bordure et icône roses.
export function FormAlert({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="flex items-start gap-2 rounded-lg border-[1.5px] border-destructive bg-card p-3 text-sm text-card-foreground">
      <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive" />
      {children}
    </p>
  );
}
