import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { TeamSwitcher } from "@/components/team-switcher";
import { CardSection } from "@/components/ui/card-section";
import { messageDateLabel } from "@/lib/format";
import { requireAccess } from "@/lib/session";
import { getMyTeam } from "@/lib/team";
import { getRecentMessages } from "@/lib/team-message-data";

import { MessageForm } from "./message-form";

export default function GroupePage() {
  return (
    <Suspense>
      <Groupe />
    </Suspense>
  );
}

// EF-63 : le coach écrit, toute l'équipe lit. Donnée d'équipe, sans lien avec le ressenti.
async function Groupe() {
  await connection();
  const user = await requireAccess();
  const team = await getMyTeam(user.id);
  const messages = team ? await getRecentMessages(team.id) : [];

  return (
    <AppShell back={{ href: "/accueil", label: "Accueil" }}>
      <h1>Message du coach</h1>
      <TeamSwitcher userId={user.id} />
      {user.role === "COACH" && team && <MessageForm key={team.id} teamId={team.id} />}
      {messages.length === 0 ? (
        <p className="text-sm text-muted-foreground">Pas encore de message.</p>
      ) : (
        messages.map((m) => (
          <CardSection key={m.id}>
            <p className="text-[15px] leading-[22px] whitespace-pre-line">{m.body}</p>
            <p className="text-xs leading-4 text-muted-foreground">
              {m.authorName} · {messageDateLabel(m.createdAt)}
            </p>
          </CardSection>
        ))
      )}
    </AppShell>
  );
}
