// Interrupteur envoyé par un formulaire (Server Action) : un tap = un envoi, ça marche sans JavaScript.
export function SwitchForm({
  action,
  fields,
  checked,
  label,
  disabled,
}: {
  action: (formData: FormData) => Promise<void>;
  fields: Record<string, string>;
  checked: boolean;
  label: string;
  disabled?: boolean;
}) {
  return (
    <form action={action} className="shrink-0">
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <input type="hidden" name="value" value={String(!checked)} />
      {/* Cible de 44 px de haut, piste de 56 x 32 centrée. */}
      <button
        type="submit"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        className="flex h-11 w-14 items-center justify-center outline-none disabled:opacity-40"
      >
        <span
          className={`flex h-8 w-14 items-center rounded-full p-[3px] ${checked ? "justify-end bg-primary" : "justify-start bg-input"}`}
        >
          <span className="block size-[26px] rounded-full bg-card shadow-sm" />
        </span>
      </button>
    </form>
  );
}
