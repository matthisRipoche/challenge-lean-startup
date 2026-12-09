import { cn } from "cn"

// Carte de l'écran connecté : fond blanc, rayon 20 px.
function CardSection({ className, ...props }: React.ComponentProps<"section">) {
  return (
    <section
      className={cn("flex flex-col gap-3 rounded-[20px] border border-border bg-card p-4 text-card-foreground", className)}
      {...props}
    />
  )
}

export { CardSection }
