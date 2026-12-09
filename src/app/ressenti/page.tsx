import { LifeBuoy } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { getCycleEnabled, getMyFeelings, getPseudonymId } from "@/lib/feeling-data";
import { parisDay } from "@/lib/feeling";
import { dayLabel } from "@/lib/format";
import { requireRole } from "@/lib/session";
import { getSharing, sharingSummary } from "@/lib/sharing";
import { listMyTeams } from "@/lib/team";

import { FeelingForm } from "./feeling-form";

export default function RessentiPage() {
  return (
    <Suspense>
      <Ressenti />
    </Suspense>
  );
}

async function Ressenti() {
  await connection();
  const user = await requireRole("PLAYER");
  if (!(await getPseudonymId(user.id))) redirect("/consentement-ressenti");
  const [feelings, cycleEnabled, teams] = await Promise.all([getMyFeelings(user.id), getCycleEnabled(user.id), listMyTeams(user.id)]);
  const now = new Date();
  const existing = feelings.find((f) => f.day === parisDay(now));

  // Le rappel dit tout ce que voient les coachs, équipe par équipe (RG-11).
  const summaries = await Promise.all(
    teams.map(async (team) => ({ team, summary: sharingSummary(await getSharing(user.id, team.id)) })),
  );
  const shared = summaries
    .flatMap(({ team, summary }) => (summary ? [teams.length > 1 ? `${team.name} · ${summary}` : summary] : []))
    .join(" / ");

  return (
    <AppShell back={{ href: "/accueil", label: "Accueil" }}>
      <div className="flex flex-col gap-1">
        <h1>
          Comment tu te <span className="accent">sens</span> ?
        </h1>
        <p className="text-sm text-muted-foreground first-letter:uppercase">{dayLabel(now)} · un ressenti par jour, 30 s</p>
      </div>
      <FeelingForm
        initial={existing ? { fatigue: existing.fatigue, pain: existing.pain, stress: existing.stress, motivation: existing.motivation, sleep: existing.sleep } : {}}
        initialComment={existing?.comment ?? ""}
        initialCycle={existing?.cyclePhase ?? null}
        initialVoice={existing?.voice ?? null}
        cycleEnabled={cycleEnabled}
        sharedSummary={shared || null}
      />
      <Link href="/ressources" className="flex min-h-11 items-center justify-center gap-2 text-sm font-semibold text-link hover:text-link-hover">
        <LifeBuoy aria-hidden className="size-4" />
        Ça ne va pas
      </Link>
    </AppShell>
  );
}
