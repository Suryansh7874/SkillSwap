-- CreateEnum
CREATE TYPE "ProgressStatus" AS ENUM ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED');

-- CreateEnum
CREATE TYPE "MilestoneStatus" AS ENUM ('PENDING', 'COMPLETED');

-- CreateTable
CREATE TABLE "LearningProgress" (
    "progressId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,
    "learningGoal" TEXT NOT NULL,
    "currentLevel" "Proficiency" NOT NULL DEFAULT 'BEGINNER',
    "targetLevel" "Proficiency" NOT NULL DEFAULT 'INTERMEDIATE',
    "progressPercentage" INTEGER NOT NULL DEFAULT 0,
    "targetDate" TIMESTAMP(3),
    "status" "ProgressStatus" NOT NULL DEFAULT 'NOT_STARTED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LearningProgress_pkey" PRIMARY KEY ("progressId")
);

-- CreateTable
CREATE TABLE "ProgressMilestone" (
    "milestoneId" TEXT NOT NULL,
    "progressId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "MilestoneStatus" NOT NULL DEFAULT 'PENDING',
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProgressMilestone_pkey" PRIMARY KEY ("milestoneId")
);

-- CreateTable
CREATE TABLE "ProgressHistory" (
    "historyId" TEXT NOT NULL,
    "progressId" TEXT NOT NULL,
    "percentage" INTEGER NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProgressHistory_pkey" PRIMARY KEY ("historyId")
);

-- CreateIndex
CREATE INDEX "LearningProgress_userId_status_idx" ON "LearningProgress"("userId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "LearningProgress_userId_skillId_key" ON "LearningProgress"("userId", "skillId");

-- CreateIndex
CREATE INDEX "ProgressMilestone_progressId_idx" ON "ProgressMilestone"("progressId");

-- CreateIndex
CREATE INDEX "ProgressHistory_progressId_createdAt_idx" ON "ProgressHistory"("progressId", "createdAt");

-- AddForeignKey
ALTER TABLE "LearningProgress" ADD CONSTRAINT "LearningProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("userId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LearningProgress" ADD CONSTRAINT "LearningProgress_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("skillId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProgressMilestone" ADD CONSTRAINT "ProgressMilestone_progressId_fkey" FOREIGN KEY ("progressId") REFERENCES "LearningProgress"("progressId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProgressHistory" ADD CONSTRAINT "ProgressHistory_progressId_fkey" FOREIGN KEY ("progressId") REFERENCES "LearningProgress"("progressId") ON DELETE CASCADE ON UPDATE CASCADE;
