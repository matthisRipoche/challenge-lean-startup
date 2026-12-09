import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { AuthShell } from "@/components/auth-shell";
import { TeamPicker } from "@/components/team-picker";
import { requireAccess } from "@/lib/session";
import { listMyTeams } from "@/lib/team";

export default function ChoisirEquipePage() {
  return (
    <AuthShell>
      <div className="flex flex-col gap-1">
        <h1>Quelle équipe ?</h1>
        <p className="text-[13px] leading-[19px] text-muted-foreground">Tu pourras en changer depuis ton profil.</p>
      </div>
      <Suspense>
        <Teams />
      </Suspense>
    </AuthShell>
  );
}

async function Teams() {
  await connection();
  const user = await requireAccess();
  const teams = await listMyTeams(user.id);
  if (teams.length === 0) redirect("/equipe");
  return <TeamPicker teams={teams} />;
}
