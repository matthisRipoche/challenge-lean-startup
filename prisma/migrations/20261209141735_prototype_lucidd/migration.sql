/*
  Warnings:

  - You are about to drop the column `feelings` on the `SharingChoice` table. All the data in the column will be lost.
  - You are about to drop the column `reviews` on the `SharingChoice` table. All the data in the column will be lost.
  - You are about to drop the `CheckIn` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `MatchReview` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `fileKey` to the `Video` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "AttendanceStatus" AS ENUM ('PRESENT', 'ABSENT');

-- CreateEnum
CREATE TYPE "mental"."CyclePhase" AS ENUM ('MENSTRUATION', 'AFTER_MENSTRUATION', 'OVULATION', 'BEFORE_MENSTRUATION');

-- CreateEnum
CREATE TYPE "mental"."FeelingMoment" AS ENUM ('BEFORE', 'AFTER');

-- AlterTable
ALTER TABLE "SharingChoice" DROP COLUMN "feelings",
DROP COLUMN "reviews",
ADD COLUMN     "cycle" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "detail" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "globalMood" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "StatAction" ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "TeamSession" ADD COLUMN     "callupsPublishedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Video" ADD COLUMN     "fileKey" TEXT NOT NULL;

-- DropTable
DROP TABLE "mental"."CheckIn";

-- DropTable
DROP TABLE "mental"."MatchReview";

-- CreateTable
CREATE TABLE "Attendance" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "status" "AttendanceStatus" NOT NULL,
    "answeredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Attendance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Callup" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "selected" BOOLEAN NOT NULL,
    "justification" TEXT,

    CONSTRAINT "Callup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeamMessage" (
    "id" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TeamMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlaySystem" (
    "id" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "fileKey" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlaySystem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoachMatchReview" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CoachMatchReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mental"."Feeling" (
    "id" TEXT NOT NULL,
    "pseudonymId" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "moment" "mental"."FeelingMoment" NOT NULL,
    "fatigue" INTEGER NOT NULL,
    "pain" INTEGER NOT NULL,
    "stress" INTEGER NOT NULL,
    "motivation" INTEGER NOT NULL,
    "sleep" INTEGER NOT NULL,
    "comment" TEXT,
    "voiceKey" TEXT,
    "voiceSeconds" INTEGER,
    "cyclePhase" "mental"."CyclePhase",
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Feeling_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mental"."FeelingSettings" (
    "pseudonymId" TEXT NOT NULL,
    "cycleEnabled" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "FeelingSettings_pkey" PRIMARY KEY ("pseudonymId")
);

-- CreateIndex
CREATE UNIQUE INDEX "Attendance_sessionId_playerId_key" ON "Attendance"("sessionId", "playerId");

-- CreateIndex
CREATE UNIQUE INDEX "Callup_sessionId_playerId_key" ON "Callup"("sessionId", "playerId");

-- CreateIndex
CREATE UNIQUE INDEX "CoachMatchReview_sessionId_key" ON "CoachMatchReview"("sessionId");

-- CreateIndex
CREATE INDEX "Feeling_pseudonymId_createdAt_idx" ON "mental"."Feeling"("pseudonymId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Feeling_pseudonymId_sessionId_moment_key" ON "mental"."Feeling"("pseudonymId", "sessionId", "moment");

-- AddForeignKey
ALTER TABLE "Attendance" ADD CONSTRAINT "Attendance_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "TeamSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Attendance" ADD CONSTRAINT "Attendance_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Callup" ADD CONSTRAINT "Callup_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "TeamSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Callup" ADD CONSTRAINT "Callup_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamMessage" ADD CONSTRAINT "TeamMessage_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamMessage" ADD CONSTRAINT "TeamMessage_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlaySystem" ADD CONSTRAINT "PlaySystem_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachMatchReview" ADD CONSTRAINT "CoachMatchReview_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "TeamSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;
