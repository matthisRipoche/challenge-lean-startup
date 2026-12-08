import { connection } from "next/server";
import { Suspense } from "react";

import { pluralize } from "@/lib/format";
import { checkDatabase } from "@/lib/health";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-4 py-16">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">Appli stats et suivi mental</h1>
        <p className="text-muted-foreground">Page de vérification de l&apos;installation.</p>
      </div>
      <Suspense fallback={<StatusCard label="Vérification de la base…" />}>
        <DatabaseStatus />
      </Suspense>
    </main>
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
    ok: "border-green-600",
    error: "border-destructive text-destructive",
  }[tone];

  return (
    <div role="status" className={`rounded-lg border-2 p-4 ${toneClass}`}>
      <p className="font-medium">{label}</p>
      {detail && <p className="text-sm text-muted-foreground">{detail}</p>}
    </div>
  );
}
