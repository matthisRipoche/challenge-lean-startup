import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { AuthShell } from "@/components/auth-shell";
import { buttonVariants } from "@/components/ui/button";
import { pluralize } from "@/lib/format";
import { getAuthMode } from "@/lib/auth-mode";
import { checkDatabase } from "@/lib/health";
import { getSessionUser } from "@/lib/session";

export default function Home() {
  return (
    <AuthShell>
      <div className="flex flex-col gap-2">
        <h1>Appli stats et suivi mental</h1>
        <p className="text-sm text-muted-foreground">Page de vérification de l&apos;installation.</p>
      </div>
      <Suspense>
        <AuthLinks />
      </Suspense>
      <Suspense fallback={<StatusCard label="Vérification de la base…" />}>
        <DatabaseStatus />
      </Suspense>
    </AuthShell>
  );
}

async function AuthLinks() {
  const user = await getSessionUser();

  if (user) {
    return (
      <Link href="/accueil" className={buttonVariants({ size: "lg" })}>
        Ouvrir mon accueil
      </Link>
    );
  }

  if (getAuthMode() === "profil") {
    return (
      <Link href="/profil" className={buttonVariants({ size: "lg" })}>
        Choisir mon profil
      </Link>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <Link href="/inscription" className={buttonVariants({ size: "lg" })}>
        Créer mon compte
      </Link>
      <Link href="/connexion" className={buttonVariants({ variant: "secondary", size: "lg" })}>
        Me connecter
      </Link>
    </div>
  );
}

async function DatabaseStatus() {
  await connection();
  const health = await checkDatabase();

  if (!health.ok) {
    return <StatusCard label={health.error} tone="error" />;
  }

  return (
    <StatusCard
      label="Base connectée"
      detail={`${pluralize(health.teamCount, "équipe")} ${health.teamCount > 1 ? "enregistrées" : "enregistrée"}`}
      tone="ok"
    />
  );
}

function StatusCard({
  label,
  detail,
  tone = "neutral",
}: {
  label: string;
  detail?: string;
  tone?: "neutral" | "ok" | "error";
}) {
  const toneClass = {
    neutral: "border-border",
    ok: "border-secondary",
    error: "border-destructive",
  }[tone];

  return (
    <div role="status" className={`rounded-2xl border-[1.5px] bg-card p-4 ${toneClass}`}>
      <p className="font-medium">{label}</p>
      {detail && <p className="text-[13px] text-muted-foreground">{detail}</p>}
    </div>
  );
}
