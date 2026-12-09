-- Le partage du ressenti se choisit équipe par équipe.
ALTER TABLE "SharingChoice" ADD COLUMN "teamId" TEXT;

-- Les choix existants restent attachés à la première équipe rejointe : aucune autre équipe n'y gagne un accès.
UPDATE "SharingChoice" AS s SET "teamId" = (
  SELECT m."teamId" FROM "TeamMember" AS m WHERE m."userId" = s."userId" ORDER BY m."joinedAt" LIMIT 1
);
DELETE FROM "SharingChoice" WHERE "teamId" IS NULL;

ALTER TABLE "SharingChoice" ALTER COLUMN "teamId" SET NOT NULL;
DROP INDEX "SharingChoice_userId_key";
CREATE UNIQUE INDEX "SharingChoice_userId_teamId_key" ON "SharingChoice"("userId", "teamId");
ALTER TABLE "SharingChoice" ADD CONSTRAINT "SharingChoice_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;
