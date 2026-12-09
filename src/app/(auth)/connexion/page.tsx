import { AuthShell } from "@/components/auth-shell";

import { SignInForm } from "./sign-in-form";

export default function ConnexionPage() {
  return (
    <AuthShell>
      <h1>Content de te revoir</h1>
      <SignInForm />
    </AuthShell>
  );
}
