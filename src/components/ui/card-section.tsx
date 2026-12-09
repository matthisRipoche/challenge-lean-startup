import { cn } from "cn"

// Carte de l'écran connecté : fond blanc, rayon 16 px, ombre légère.
function CardSection({ className, ...props }: React.ComponentProps<"section">) {
  return (
    <section
      className={cn("flex flex-col gap-3 rounded-2xl bg-card shadow-[0_2px_10px_rgba(23,23,23,.05)] p-4 text-card-foreground", className)}
      {...props}
    />
  )
}

export { CardSection }
