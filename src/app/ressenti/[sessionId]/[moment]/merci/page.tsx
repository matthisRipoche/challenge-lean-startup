import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { buttonVariants } from "@/components/ui/button";
import { getMySession } from "@/lib/feeling-data";
import { momentFromSlug } from "@/lib/feeling";
import { requireRole } from "@/lib/session";

export default function MerciPage({ params }: { params: Promise<{ sessionId: string; moment: string }> }) {
  return (
    <Suspense>
      <Merci params={params} />
    </Suspense>
  );
}

async function Merci({ params }: { params: Promise<{ sessionId: string; moment: string }> }) {
  await connection();
  const { sessionId, moment: slug } = await params;
  const user = await requireRole("PLAYER");
  const moment = momentFromSlug(slug);
  if (!moment) notFound();
  if (!(await getMySession(user.id, sessionId))) notFound();

  return (
    <AppShell>
      <div className="flex flex-col items-start gap-2.5 rounded-[20px] bg-foreground p-5 text-background">
        <h1>C&apos;est noté, {user.name}.</h1>
        <p className="text-sm leading-[21px]">
          {moment === "BEFORE" ? "Ton ressenti reste privé, sauf ce que tu partages. Bonne séance." : "Ton ressenti reste privé, sauf ce que tu partages. Bien joué d'avoir pris le temps."}
        </p>
      </div>
      <div className="mt-auto flex flex-col gap-2.5">
        <Link href={`/ressenti/${sessionId}/${slug}`} className={buttonVariants({ variant: "outline", size: "lg", className: "border-input" })}>
          Modifier mon ressenti
        </Link>
        <Link href="/accueil" className={buttonVariants({ size: "lg" })}>
          Retour à l&apos;accueil
        </Link>
      </div>
    </AppShell>
  );
}
