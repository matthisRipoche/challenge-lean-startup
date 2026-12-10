-- Score d'un match (local / visiteur) et lieu d'une séance : trois colonnes facultatives, en une seule instruction.
ALTER TABLE "public"."TeamSession" ADD COLUMN "place" TEXT, ADD COLUMN "scoreHome" INTEGER, ADD COLUMN "scoreAway" INTEGER;
