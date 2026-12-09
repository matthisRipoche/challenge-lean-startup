import { Check } from "lucide-react"
import { cn } from "cn"

// Case à cocher native (valeur envoyée avec le formulaire), cible tactile de 44 px.
function CheckboxInput({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<"input">, "type" | "children"> & { children: React.ReactNode }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
      <input type="checkbox" className={cn("peer sr-only", className)} {...props} />
      <span
        aria-hidden
        className="flex size-6 shrink-0 items-center justify-center rounded-[7px] border-[1.5px] border-input bg-card text-secondary-foreground peer-checked:border-secondary peer-checked:bg-secondary peer-checked:[&_svg]:opacity-100 peer-focus-visible:border-ring peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50 peer-aria-invalid:border-destructive"
      >
        <Check className="size-4 opacity-0" strokeWidth={3} />
      </span>
      <span className="flex-1">{children}</span>
    </label>
  )
}

export { CheckboxInput }
