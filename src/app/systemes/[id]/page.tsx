import Link from "next/link";
import { ChevronLeft, FileText } from "lucide-react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { buttonVariants } from "@/components/ui/button";
import { getPlaySystemView } from "@/lib/play-systems-data";
import { requireAccess } from "@/lib/session";
import { listMyTeams } from "@/lib/team";

export default function SystemePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense>
      <Systeme params={params} />
    </Suspense>
  );
}

// EF-65 : plein écran. Le zoom au pincement du navigateur reste actif.
async function Systeme({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const user = await requireAccess();
  const teams = await listMyTeams(user.id);
  const system = await getPlaySystemView(teams.map((team) => team.id), id);
  if (!system) notFound();
  const isPdf = system.contentType === "application/pdf";

  return (
    <main className="flex min-h-dvh flex-1 flex-col gap-4 bg-foreground p-4 text-background">
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4">
        <Link href={system.sessionId ? `/calendrier/${system.sessionId}` : "/calendrier"} className="-ml-1 flex min-h-11 w-fit items-center gap-1 text-sm font-semibold">
          <ChevronLeft aria-hidden className="size-4" />
          Le match
        </Link>
        <h1 className="text-xl font-semibold">{system.title}</h1>
        {isPdf ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
            <FileText aria-hidden className="size-16" />
            <p>Ce schéma est un PDF.</p>
            <Link href={`/systemes/${system.id}/fichier`} target="_blank" className={buttonVariants({ size: "lg", variant: "secondary" })}>
              Ouvrir le PDF
            </Link>
          </div>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- fichier privé servi par redirection signée
          <img src={`/systemes/${system.id}/fichier`} alt={`Schéma : ${system.title}`} className="w-full rounded-lg bg-card object-contain" />
        )}
      </div>
    </main>
  );
}
