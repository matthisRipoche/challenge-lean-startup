-- AlterTable
ALTER TABLE "PlaySystem" ADD COLUMN     "sessionId" TEXT;

-- CreateIndex
CREATE INDEX "PlaySystem_sessionId_idx" ON "PlaySystem"("sessionId");

-- AddForeignKey
ALTER TABLE "PlaySystem" ADD CONSTRAINT "PlaySystem_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "TeamSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

