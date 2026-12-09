import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { CardSection } from "@/components/ui/card-section";
import { STAT_TYPE_REMINDER } from "@/lib/stat-templates";
import { requireCoachTeam } from "@/lib/team";

import { NouveauTypeForm } from "./nouveau-type-form";

export default function NouveauTypePage() {
  return (
    <Suspense>
      <Nouveau />
    </Suspense>
  );
}

async function Nouveau() {
  await requireCoachTeam();
  return (
    <AppShell back={{ href: "/equipe/gestion/types", label: "Types de stats" }}>
      <div className="flex flex-col gap-1">
        <h1>Nouveau type de stat</h1>
        <p className="rounded-2xl border-[1.5px] border-primary bg-card p-4 text-sm">{STAT_TYPE_REMINDER}</p>
      </div>
      <CardSection>
        <NouveauTypeForm />
      </CardSection>
    </AppShell>
  );
}
