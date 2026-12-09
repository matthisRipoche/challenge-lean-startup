import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { VideoPlayer } from "@/components/video-player";
import { VideoUploader } from "@/components/video-uploader";
import { sessionTitle } from "@/lib/feeling";
import { dayLabel } from "@/lib/format";
import { getCoachSessionTeam } from "@/lib/team";
import { getVideoScreen } from "@/lib/video-data";

export default function VideoPage({ params }: PageProps<"/video/[sessionId]">) {
  return (
    <Suspense>
      <Video params={params} />
    </Suspense>
  );
}

// EF-40 à EF-42 : coach de l'équipe seulement ; un match d'une autre équipe : 404.
async function Video({ params }: { params: PageProps<"/video/[sessionId]">["params"] }) {
  await connection();
  const { sessionId } = await params;
  const { team } = await getCoachSessionTeam(sessionId);
  if (!team) notFound();
  const screen = await getVideoScreen(team.id, sessionId);
  if (!screen) notFound();
  const { session, hasVideo } = screen;

  return (
    <AppShell back={{ href: `/calendrier/${session.id}`, label: "Match" }}>
      <div className="flex flex-col gap-1">
        <h1>Vidéo du match</h1>
        <p className="text-sm text-muted-foreground">
          {sessionTitle(session)} · {dayLabel(session.date)}
        </p>
      </div>
      {hasVideo ? <VideoPlayer src={`/video/${session.id}/fichier`} /> : <VideoUploader sessionId={session.id} />}
      <p className="text-center text-xs leading-[17px] text-muted-foreground">Visible par le coach seulement.</p>
    </AppShell>
  );
}
