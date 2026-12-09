import { AuthShell } from "@/components/auth-shell";

import { SignInForm } from "./sign-in-form";

export default function ConnexionPage() {
  return (
    <AuthShell>
      <h1>
        Content de te <span className="accent">revoir</span>
      </h1>
      <SignInForm />
    </AuthShell>
  );
}
