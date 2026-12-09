-- CreateEnum
CREATE TYPE "Role" AS ENUM ('PLAYER', 'COACH');

-- CreateEnum
CREATE TYPE "SessionType" AS ENUM ('MATCH', 'TRAINING');

-- CreateEnum
CREATE TYPE "StatMode" AS ENUM ('COUNTER', 'SUCCESS');

-- CreateEnum
CREATE TYPE "ActionResult" AS ENUM ('SUCCESS', 'FAILURE');

-- AlterTable
ALTER TABLE "Team" ADD COLUMN     "category" TEXT,
ADD COLUMN     "club" TEXT,
ADD COLUMN     "level" TEXT;

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT,
    "email" TEXT NOT NULL,
    "birthDate" DATE NOT NULL,
    "weight" INTEGER,
    "occupation" TEXT,
    "sex" TEXT,
    "role" "Role" NOT NULL,
    "cguAcceptedAt" TIMESTAMP(3) NOT NULL,
    "cguVersion" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ParentalConsent" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "parentEmail" TEXT NOT NULL,
    "grantedAt" TIMESTAMP(3) NOT NULL,
    "textVersion" TEXT NOT NULL,

    CONSTRAINT "ParentalConsent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MentalConsent" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "pseudonymId" TEXT NOT NULL,
    "grantedAt" TIMESTAMP(3) NOT NULL,
    "withdrawnAt" TIMESTAMP(3),
    "textVersion" TEXT NOT NULL,

    CONSTRAINT "MentalConsent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SharingChoice" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "feelings" BOOLEAN NOT NULL DEFAULT false,
    "reviews" BOOLEAN NOT NULL DEFAULT false,
    "comments" BOOLEAN NOT NULL DEFAULT false,
    "modifiedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SharingChoice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeamMember" (
    "id" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TeamMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StatType" (
    "id" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "mode" "StatMode" NOT NULL,
    "position" INTEGER NOT NULL,
    "archived" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "StatType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeamSession" (
    "id" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "type" "SessionType" NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "opponent" TEXT,
    "home" BOOLEAN,
    "entryDoneAt" TIMESTAMP(3),

    CONSTRAINT "TeamSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Video" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "imageRightConfirmedAt" TIMESTAMP(3) NOT NULL,
    "importedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Video_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StatAction" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "statTypeId" TEXT NOT NULL,
    "result" "ActionResult",
    "videoTime" INTEGER,

    CONSTRAINT "StatAction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mental"."CheckIn" (
    "id" TEXT NOT NULL,
    "pseudonymId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "mood" INTEGER NOT NULL,
    "stress" INTEGER NOT NULL,
    "confidence" INTEGER NOT NULL,
    "motivation" INTEGER NOT NULL,
    "sleep" INTEGER NOT NULL,

    CONSTRAINT "CheckIn_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mental"."MatchReview" (
    "id" TEXT NOT NULL,
    "pseudonymId" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "performance" INTEGER NOT NULL,
    "pressure" INTEGER NOT NULL,
    "concentration" INTEGER NOT NULL,
    "wentWell" TEXT,
    "wentLessWell" TEXT,
    "hiddenFromCoach" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "MatchReview_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "ParentalConsent_userId_key" ON "ParentalConsent"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "MentalConsent_userId_key" ON "MentalConsent"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "MentalConsent_pseudonymId_key" ON "MentalConsent"("pseudonymId");

-- CreateIndex
CREATE UNIQUE INDEX "SharingChoice_userId_key" ON "SharingChoice"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "TeamMember_teamId_userId_key" ON "TeamMember"("teamId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "StatType_teamId_code_key" ON "StatType"("teamId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "Video_sessionId_key" ON "Video"("sessionId");

-- CreateIndex
CREATE INDEX "CheckIn_pseudonymId_date_idx" ON "mental"."CheckIn"("pseudonymId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "MatchReview_pseudonymId_sessionId_key" ON "mental"."MatchReview"("pseudonymId", "sessionId");

-- AddForeignKey
ALTER TABLE "ParentalConsent" ADD CONSTRAINT "ParentalConsent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MentalConsent" ADD CONSTRAINT "MentalConsent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SharingChoice" ADD CONSTRAINT "SharingChoice_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamMember" ADD CONSTRAINT "TeamMember_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamMember" ADD CONSTRAINT "TeamMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StatType" ADD CONSTRAINT "StatType_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamSession" ADD CONSTRAINT "TeamSession_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Video" ADD CONSTRAINT "Video_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "TeamSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StatAction" ADD CONSTRAINT "StatAction_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "TeamSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StatAction" ADD CONSTRAINT "StatAction_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StatAction" ADD CONSTRAINT "StatAction_statTypeId_fkey" FOREIGN KEY ("statTypeId") REFERENCES "StatType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
