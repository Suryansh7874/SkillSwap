
import prisma from "../config/database";
import { createNotificationService } from "./notification.service";

// Notification helper
async function notifyVerificationEvent(
  data: Parameters<typeof createNotificationService>[0]
) {
  try {
    await createNotificationService(data);
  } catch (error) {
    console.error("Verification notification failed:", error);
  }
}

// Create verification request
export async function createVerificationService(
  userId: string,
  data: {
    skillId: string;
    evidenceType:
      | "GITHUB_PROJECT"
      | "LIVE_DEMO"
      | "PRACTICAL_ASSESSMENT"
      | "CERTIFICATE"
      | "OTHER";
    evidenceUrl?: string;
    description: string;
  }
) {
  const skill = await prisma.skill.findUnique({
    where: { skillId: data.skillId },
  });

  if (!skill) throw new Error("Skill not found");

  const existing = await prisma.skillVerification.findFirst({
    where: {
      userId,
      skillId: data.skillId,
      status: { in: ["PENDING", "APPROVED"] },
    },
  });

  if (existing) {
    throw new Error("A pending or approved verification already exists");
  }

  return prisma.skillVerification.create({
    data: {
      userId,
      ...data,
    },
    include: { skill: true },
  });
}

// Get current user's verification requests
export async function getMyVerificationsService(userId: string) {
  return prisma.skillVerification.findMany({
    where: { userId },
    include: {
      skill: true,
      reviewer: {
        select: { userId: true, name: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

// Get all pending verification requests
// Route must be protected using requireRole("ADMIN")
export async function getPendingVerificationsService() {
  return prisma.skillVerification.findMany({
    where: { status: "PENDING" },
    include: {
      skill: true,
      user: {
        select: { userId: true, name: true },
      },
    },
    orderBy: { createdAt: "asc" },
  });
}

// Review verification request
export async function reviewVerificationService(
  reviewerId: string,
  verificationId: string,
  data: {
    status: "APPROVED" | "REJECTED" | "REVISION_REQUESTED";
    reviewerNote: string;
  }
) {
  // Step 1: Verify reviewer exists and is an active ADMIN
  const reviewer = await prisma.user.findUnique({
    where: { userId: reviewerId },
    select: {
      userId: true,
      role: true,
      accountStatus: true,
    },
  });

  if (!reviewer || reviewer.accountStatus !== "ACTIVE") {
    throw new Error("Unauthorized reviewer");
  }

  if (reviewer.role !== "ADMIN") {
    throw new Error("Only admins can review skill verifications");
  }

  // Step 2: Find verification request
  const verification = await prisma.skillVerification.findUnique({
    where: { verificationId },
    include: { skill: true },
  });

  if (!verification) {
    throw new Error("Verification not found");
  }

  // Step 3: Prevent self-review
  if (verification.userId === reviewerId) {
    throw new Error("You cannot verify your own skill");
  }

  // Step 4: Only pending requests can be reviewed
  if (verification.status !== "PENDING") {
    throw new Error("Verification is not pending");
  }

  // Step 5: Update verification
  const reviewedVerification = await prisma.skillVerification.update({
    where: { verificationId },
    data: {
      reviewerId,
      status: data.status,
      reviewerNote: data.reviewerNote,
      reviewedAt: new Date(),
    },
    include: { skill: true },
  });

  // Step 6: Prepare notification
  const notificationDetails = {
    APPROVED: {
      title: "Skill verification approved",
      message: `Your ${verification.skill.name} skill has been verified successfully.`,
    },
    REJECTED: {
      title: "Skill verification rejected",
      message: `Your verification request for ${verification.skill.name} was rejected.`,
    },
    REVISION_REQUESTED: {
      title: "Verification revision requested",
      message: `Please improve the evidence for your ${verification.skill.name} skill and submit it again.`,
    },
  }[data.status];

  // Step 7: Notify the student
  await notifyVerificationEvent({
    userId: verification.userId,
    actorId: reviewerId,
    type: "VERIFICATION_REVIEWED",
    title: notificationDetails.title,
    message: notificationDetails.message,
    resourceType: "VERIFICATION",
    resourceId: verificationId,
  });

  return reviewedVerification;
}

// Endorse another student's skill
export async function endorseSkillService(
  giverId: string,
  data: {
    receiverId: string;
    skillId: string;
    message?: string;
  }
) {
  if (giverId === data.receiverId) {
    throw new Error("You cannot endorse yourself");
  }

  const [receiver, skill, connection] = await Promise.all([
    prisma.user.findUnique({
      where: { userId: data.receiverId },
    }),
    prisma.skill.findUnique({
      where: { skillId: data.skillId },
    }),
    prisma.connection.findFirst({
      where: {
        status: "ACCEPTED",
        OR: [
          { senderId: giverId, receiverId: data.receiverId },
          { senderId: data.receiverId, receiverId: giverId },
        ],
      },
    }),
  ]);

  if (!receiver) throw new Error("User not found");
  if (!skill) throw new Error("Skill not found");

  if (!connection) {
    throw new Error("You must be connected to endorse this student");
  }

  const receiverHasSkill = await prisma.userSkill.findFirst({
    where: {
      userId: data.receiverId,
      skillId: data.skillId,
    },
  });

  if (!receiverHasSkill) {
    throw new Error("Student has not added this skill to their profile");
  }

  return prisma.skillEndorsement.create({
    data: {
      giverId,
      ...data,
    },
  });
}

// Get endorsements for a particular user's skill
export async function getSkillEndorsementsService(
  userId: string,
  skillId: string
) {
  return prisma.skillEndorsement.findMany({
    where: {
      receiverId: userId,
      skillId,
    },
    include: {
      giver: {
        select: { userId: true, name: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

// Get officially verified skills of a user
export async function getVerifiedSkillsService(userId: string) {
  return prisma.skillVerification.findMany({
    where: {
      userId,
      status: "APPROVED",
    },
    include: {
      skill: true,
      reviewer: {
        select: { userId: true, name: true },
      },
    },
  });
}
