// Seed du prototype (EF-02) : remplace les données de démo, jamais les autres comptes.
// Rejouable : lancé à chaque déploiement par l'image « migrate » et par la CI.
// Imports relatifs : ce script tourne avec tsx, hors de Next.js (pas de `@/`, pas de `server-only`).
import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import { buildDemoData, DEMO_EMAIL_DOMAIN, DEMO_TEAM_ID } from "../src/lib/demo-data";

async function main() {
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
  const db = new PrismaClient({ adapter });
  const data = buildDemoData(new Date());

  try {
    await db.$transaction(
      async (tx) => {
        // ---- Remise à zéro : uniquement les données de démo ----
        const demoUsers = await tx.user.findMany({
          where: { email: { endsWith: `@${DEMO_EMAIL_DOMAIN}` } },
          select: { id: true, mentalConsent: { select: { pseudonymId: true } } },
        });
        const userIds = demoUsers.map((user) => user.id);
        // Schéma mental : pas de clé étrangère, suppression explicite par pseudonyme.
        const pseudonymIds = [
          ...demoUsers.flatMap((user) => (user.mentalConsent ? [user.mentalConsent.pseudonymId] : [])),
          ...data.mentalConsents.map((consent) => consent.pseudonymId),
        ];
        await tx.feeling.deleteMany({ where: { pseudonymId: { in: pseudonymIds } } });
        await tx.feelingSettings.deleteMany({ where: { pseudonymId: { in: pseudonymIds } } });
        // Les actions pointent vers les types sans cascade : on les supprime avant l'équipe.
        await tx.statAction.deleteMany({ where: { session: { teamId: DEMO_TEAM_ID } } });
        await tx.team.deleteMany({ where: { id: DEMO_TEAM_ID } });
        await tx.user.deleteMany({ where: { id: { in: userIds } } });

        // ---- Insertion, dans l'ordre des dépendances ----
        await tx.user.createMany({ data: data.users });
        await tx.team.create({ data: data.team });
        await tx.teamMember.createMany({ data: data.members });
        await tx.statType.createMany({ data: data.statTypes });
        await tx.teamSession.createMany({ data: data.sessions });
        await tx.attendance.createMany({ data: data.attendances });
        await tx.callup.createMany({ data: data.callups });
        await tx.statAction.createMany({ data: data.statActions });
        await tx.sharingChoice.createMany({ data: data.sharing });
        await tx.mentalConsent.createMany({ data: data.mentalConsents });
        await tx.feeling.createMany({ data: data.feelings });
        await tx.feelingSettings.createMany({ data: data.feelingSettings });
        await tx.teamMessage.create({ data: data.message });
        await tx.playSystem.createMany({ data: data.playSystems });
        await tx.coachMatchReview.createMany({ data: data.coachReviews });
        await tx.video.createMany({ data: data.videos });
      },
      { timeout: 60_000 },
    );
    // Compteurs seulement : jamais de contenu de ressenti dans la sortie.
    console.log(
      `Seed : ${data.users.length} comptes, ${data.sessions.length} séances, ${data.statActions.length} actions, ${data.feelings.length} ressentis.`,
    );
  } finally {
    await db.$disconnect();
  }
}

main().catch((error) => {
  console.error("Seed en échec :", error instanceof Error ? error.message : "erreur inconnue");
  process.exit(1);
});
