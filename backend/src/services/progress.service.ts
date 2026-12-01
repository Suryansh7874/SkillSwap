
import prisma from "../config/database";

export async function createProgressService(
  userId: string,
  data: {
    skillId: string;
    learningGoal: string;
    currentLevel?: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
    targetLevel?: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
    targetDate?: string;
  }
) {
  const skill = await prisma.skill.findUnique({
    where: { skillId: data.skillId },
  });

  if (!skill) throw new Error("Skill not found");

  const existing = await prisma.learningProgress.findUnique({
    where: {
      userId_skillId: {
        userId,
        skillId: data.skillId,
      },
    },
  });

  if (existing) {
    throw new Error("Progress already exists for this skill");
  }

  return prisma.learningProgress.create({
    data: {
      userId,
      skillId: data.skillId,
      learningGoal: data.learningGoal,
      currentLevel: data.currentLevel ?? "BEGINNER",
      targetLevel: data.targetLevel ?? "INTERMEDIATE",
      targetDate: data.targetDate ? new Date(data.targetDate) : null,
      history: {
        create: {
          percentage: 0,
          note: "Learning goal created",
        },
      },
    },
    include: {
      skill: true,
      milestones: true,
      history: true,
    },
  });
}

export async function getMyProgressService(userId: string) {
  return prisma.learningProgress.findMany({
    where: { userId },
    include: {
      skill: true,
      milestones: true,
    },
    orderBy: { updatedAt: "desc" },
  });
}

export async function getProgressByIdService(
  userId: string,
  progressId: string
) {
  const progress = await prisma.learningProgress.findFirst({
    where: { progressId, userId },
    include: {
      skill: true,
      milestones: true,
      history: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!progress) throw new Error("Progress not found");
  return progress;
}

export async function updateProgressService(
  userId: string,
  progressId: string,
  data: {
    learningGoal?: string;
    currentLevel?: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
    targetLevel?: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
    progressPercentage?: number;
    targetDate?: string | null;
    note?: string;
  }
) {
  const existing = await prisma.learningProgress.findFirst({
    where: { progressId, userId },
  });

  if (!existing) throw new Error("Progress not found");

  const percentageChanged =
    data.progressPercentage !== undefined &&
    data.progressPercentage !== existing.progressPercentage;

  const newPercentage =
    data.progressPercentage ?? existing.progressPercentage;

  const newStatus =
    newPercentage === 100
      ? "COMPLETED"
      : newPercentage > 0
        ? "IN_PROGRESS"
        : "NOT_STARTED";

  return prisma.$transaction(async (tx) => {
    const updated = await tx.learningProgress.update({
      where: { progressId },
      data: {
        learningGoal: data.learningGoal,
        currentLevel: data.currentLevel,
        targetLevel: data.targetLevel,
        progressPercentage: data.progressPercentage,
        targetDate:
          data.targetDate === undefined
            ? undefined
            : data.targetDate === null
              ? null
              : new Date(data.targetDate),
        status: newStatus,
      },
      include: {
        skill: true,
        milestones: true,
      },
    });

    if (percentageChanged) {
      await tx.progressHistory.create({
        data: {
          progressId,
          percentage: newPercentage,
          note: data.note ?? "Progress updated",
        },
      });
    }

    return updated;
  });
}

export async function deleteProgressService(
  userId: string,
  progressId: string
) {
  const existing = await prisma.learningProgress.findFirst({
    where: { progressId, userId },
  });

  if (!existing) throw new Error("Progress not found");

  await prisma.learningProgress.delete({
    where: { progressId },
  });

  return { message: "Learning progress deleted successfully" };
}

export async function addMilestoneService(
  userId: string,
  progressId: string,
  data: { title: string; description?: string }
) {
  const progress = await prisma.learningProgress.findFirst({
    where: { progressId, userId },
  });

  if (!progress) throw new Error("Progress not found");

  return prisma.progressMilestone.create({
    data: {
      progressId,
      title: data.title,
      description: data.description,
    },
  });
}

export async function updateMilestoneService(
  userId: string,
  milestoneId: string
) {
  const milestone = await prisma.progressMilestone.findFirst({
    where: {
      milestoneId,
      progress: { userId },
    },
  });

  if (!milestone) throw new Error("Milestone not found");

  if (milestone.status === "COMPLETED") {
    throw new Error("Milestone is already completed");
  }

  return prisma.progressMilestone.update({
    where: { milestoneId },
    data: {
      status: "COMPLETED",
      completedAt: new Date(),
    },
  });
}

export async function getProgressHistoryService(
  userId: string,
  progressId: string
) {
  const progress = await prisma.learningProgress.findFirst({
    where: { progressId, userId },
  });

  if (!progress) throw new Error("Progress not found");

  return prisma.progressHistory.findMany({
    where: { progressId },
    orderBy: { createdAt: "desc" },
  });
}
