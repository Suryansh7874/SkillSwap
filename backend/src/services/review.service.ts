
import prisma from "../config/database";

export async function createReviewService(
  reviewerId: string,
  data: {
    sessionId: string;
    revieweeId: string;
    rating: number;
    feedback?: string;
  }
) {
  if (reviewerId === data.revieweeId) {
    throw new Error("You cannot review yourself");
  }

  const session = await prisma.learningSession.findUnique({
    where: { sessionId: data.sessionId },
    include: { participants: true },
  });

  if (!session || session.status !== "COMPLETED") {
    throw new Error("Only completed sessions can be reviewed");
  }

  const reviewer = session.participants.find(
    (p) => p.userId === reviewerId
  );

  const reviewee = session.participants.find(
    (p) => p.userId === data.revieweeId
  );

  if (!reviewer || !reviewee) {
    throw new Error("Both students must belong to this session");
  }

  if (
    reviewer.status !== "ACCEPTED" ||
    reviewee.status !== "ACCEPTED"
  ) {
    throw new Error("Both students must have accepted the session");
  }

  if (
    reviewer.attendanceStatus !== "PRESENT" ||
    reviewee.attendanceStatus !== "PRESENT"
  ) {
    throw new Error("Both students must have attended the session");
  }

  const existing = await prisma.review.findUnique({
    where: {
      sessionId_reviewerId_revieweeId: {
        sessionId: data.sessionId,
        reviewerId,
        revieweeId: data.revieweeId,
      },
    },
  });

  if (existing) {
    throw new Error("You have already reviewed this student for this session");
  }

  return prisma.review.create({
    data: {
      sessionId: data.sessionId,
      reviewerId,
      revieweeId: data.revieweeId,
      rating: data.rating,
      feedback: data.feedback,
    },
    include: {
      reviewer: {
        select: { userId: true, name: true },
      },
      reviewee: {
        select: { userId: true, name: true },
      },
    },
  });
}

export async function getUserReviewsService(userId: string) {
  const [reviews, statistics] = await Promise.all([
    prisma.review.findMany({
      where: { revieweeId: userId },
      include: {
        reviewer: {
          select: { userId: true, name: true },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.review.aggregate({
      where: { revieweeId: userId },
      _avg: { rating: true },
      _count: { rating: true },
    }),
  ]);

  return {
    reviews,
    statistics: {
      averageRating: statistics._avg.rating ?? 0,
      totalReviews: statistics._count.rating,
    },
  };
}

export async function getSessionReviewsService(sessionId: string) {
  return prisma.review.findMany({
    where: { sessionId },
    include: {
      reviewer: {
        select: { userId: true, name: true },
      },
      reviewee: {
        select: { userId: true, name: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getMyReviewsService(reviewerId: string) {
  return prisma.review.findMany({
    where: { reviewerId },
    include: {
      reviewee: {
        select: { userId: true, name: true },
      },
      session: {
        select: {
          sessionId: true,
          title: true,
          scheduledAt: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}
