// État renvoyé par les Server Actions des formulaires (useActionState).
// `values` ne contient jamais de mot de passe.
export type FormState =
  | {
      errors?: Record<string, string[] | undefined>;
      message?: string;
      values?: Record<string, string>;
    }
  | undefined;
