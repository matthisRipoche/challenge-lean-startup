-- Plus de mode compteur : chaque action est réussie ou ratée.
-- En transaction : une panne en cours de route ne laisse pas la base à moitié migrée.
BEGIN;

-- Les actions déjà comptées (sans résultat) deviennent des réussites : aucune n'est perdue.
UPDATE "public"."StatAction" SET "result" = 'SUCCESS' WHERE "result" IS NULL;
ALTER TABLE "public"."StatAction" ALTER COLUMN "result" SET NOT NULL;
ALTER TABLE "public"."StatType" DROP COLUMN "mode";
DROP TYPE "public"."StatMode";

COMMIT;
