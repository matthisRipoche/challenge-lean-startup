-- Le ressenti devient journalier : un seul par joueur et par jour (heure de Paris), sans lien avec une séance.
-- En transaction : une panne en cours de route ne laisse pas la base à moitié migrée.
BEGIN;

ALTER TABLE "mental"."Feeling" ADD COLUMN "day" TEXT;
UPDATE "mental"."Feeling" SET "day" = to_char(("createdAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Europe/Paris', 'YYYY-MM-DD');

-- Plusieurs ressentis le même jour (avant puis après) : seul le plus récent est gardé.
DELETE FROM "mental"."Feeling" f
USING "mental"."Feeling" newer
WHERE f."pseudonymId" = newer."pseudonymId" AND f."day" = newer."day"
  AND (f."createdAt", f."id") < (newer."createdAt", newer."id");

DROP INDEX "mental"."Feeling_pseudonymId_sessionId_moment_key";
ALTER TABLE "mental"."Feeling" ALTER COLUMN "day" SET NOT NULL, DROP COLUMN "sessionId", DROP COLUMN "moment";
DROP TYPE "mental"."FeelingMoment";
CREATE UNIQUE INDEX "Feeling_pseudonymId_day_key" ON "mental"."Feeling"("pseudonymId", "day");

COMMIT;
