import prisma from "../config/database";
import {
  PROFICIENCY_RANK,
  computeSkillAffinity,
} from "../ai/aiProvider";

export interface SmartSkillMatchItem {
  user: {
    userId: string;
    name: string;
    bio: string | null;
    college: string | null;
    department: string | null;
    profilePicture: string | null;
  };
  matchScore: number;
  matchType: "MUTUAL" | "ONE_WAY";
  theyCanTeachMe: Array<{
    skillId: string;
    skillName: string;
    proficiency: string | null;
    verified: boolean;
    endorsements: number;
  }>;
  iCanTeachThem: Array<{
    skillId: string;
    skillName: string;
    proficiency: string | null;
  }>;
  relatedMatches: Array<{
    mySkill: string;
    theirSkill: string;
    reason: string;
  }>;
  compatibilityBreakdown: {
    skillSynergy: number;
    proficiencyFit: number;
    scheduleOverlap: number;
    trustScore: number;
    contextAffinity: number;
  };
  overlappingSlots: Array<{
    dayOfWeek: string;
    startTime: string;
    endTime: string;
  }>;
  averageRating: number | null;
  reviewCount: number;
  completedSessions: number;
  connectionStatus:
    | "NONE"
    | "CONNECTED"
    | "PENDING_SENT"
    | "PENDING_RECEIVED";
  matchReasons: string[];
  aiSummary: string;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function toHHMM(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function findOverlappingAvailability(
  mySlots: Array<{ dayOfWeek: string; startTime: string; endTime: string }>,
  theirSlots: Array<{ dayOfWeek: string; startTime: string; endTime: string }>
) {
  const overlaps: Array<{
    dayOfWeek: string;
    startTime: string;
    endTime: string;
  }> = [];

  for (const mine of mySlots) {
    for (const theirs of theirSlots) {
      if (mine.dayOfWeek !== theirs.dayOfWeek) continue;
      const start = Math.max(
        toMinutes(mine.startTime),
        toMinutes(theirs.startTime)
      );
      const end = Math.min(toMinutes(mine.endTime), toMinutes(theirs.endTime));
      if (end - start >= 30) {
        overlaps.push({
          dayOfWeek: mine.dayOfWeek,
          startTime: toHHMM(start),
          endTime: toHHMM(end),
        });
      }
    }
  }

  return overlaps;
}

export async function getSmartSkillMatchesService(
  userId: string,
  options: {
    type?: "ALL" | "MUTUAL";
    limit?: number;
    excludeConnected?: boolean;
  } = {}
): Promise<SmartSkillMatchItem[]> {
  const type = options.type ?? "ALL";

  const currentUser = await prisma.user.findUnique({
    where: { userId },
    include: {
      userSkills: { include: { skill: true } },
      availabilities: true,
      groupMemberships: {
        where: { status: "ACCEPTED" },
        select: { groupId: true },
      },
      sentConnections: true,
      receivedConnections: true,
    },
  });

  if (!currentUser) {
    throw new Error("User not found");
  }

  const myLearningSkills = currentUser.userSkills.filter(
    (item) => item.skillType === "LEARN"
  );
  const myTeachingSkills = currentUser.userSkills.filter(
    (item) => item.skillType === "TEACH"
  );

  if (!myLearningSkills.length && !myTeachingSkills.length) {
    return [];
  }

  const myGroupIds = new Set(
    currentUser.groupMemberships.map((gm) => gm.groupId)
  );

  // Build connection lookup map
  const connectionMap = new Map<
    string,
    "CONNECTED" | "PENDING_SENT" | "PENDING_RECEIVED"
  >();
  for (const conn of currentUser.sentConnections) {
    if (conn.status === "ACCEPTED") {
      connectionMap.set(conn.receiverId, "CONNECTED");
    } else if (conn.status === "PENDING") {
      connectionMap.set(conn.receiverId, "PENDING_SENT");
    }
  }
  for (const conn of currentUser.receivedConnections) {
    if (conn.status === "ACCEPTED") {
      connectionMap.set(conn.senderId, "CONNECTED");
    } else if (conn.status === "PENDING") {
      connectionMap.set(conn.senderId, "PENDING_RECEIVED");
    }
  }

  const candidates = await prisma.user.findMany({
    where: {
      userId: { not: userId },
      accountStatus: "ACTIVE",
      role: "STUDENT",
      userSkills: { some: {} },
    },
    select: {
      userId: true,
      name: true,
      bio: true,
      college: true,
      department: true,
      profilePicture: true,
      userSkills: { include: { skill: true } },
      availabilities: true,
      reviewsReceived: { select: { rating: true } },
      verificationsReviewed: false,
      verificationRequests: {
        where: { status: "APPROVED" },
        select: { skillId: true },
      },
      skillEndorsementsReceived: { select: { skillId: true } },
      sessionParticipations: {
        where: {
          status: "ACCEPTED",
          session: { status: "COMPLETED" },
        },
        select: { sessionId: true },
      },
      groupMemberships: {
        where: { status: "ACCEPTED" },
        select: { groupId: true },
      },
    },
  });

  const results: SmartSkillMatchItem[] = [];

  for (const candidate of candidates) {
    const connectionStatus = connectionMap.get(candidate.userId) ?? "NONE";
    if (options.excludeConnected && connectionStatus === "CONNECTED") {
      continue;
    }

    const candidateTeaching = candidate.userSkills.filter(
      (item) => item.skillType === "TEACH"
    );
    const candidateLearning = candidate.userSkills.filter(
      (item) => item.skillType === "LEARN"
    );

    const verifiedSkillIds = new Set(
      candidate.verificationRequests.map((v) => v.skillId)
    );
    const endorsementCounts = new Map<string, number>();
    for (const end of candidate.skillEndorsementsReceived) {
      endorsementCounts.set(
        end.skillId,
        (endorsementCounts.get(end.skillId) ?? 0) + 1
      );
    }

    // 1. Exact skill matches
    const theyCanTeachMe = myLearningSkills
      .filter((mine) =>
        candidateTeaching.some((theirs) => theirs.skillId === mine.skillId)
      )
      .map((mine) => {
        const theirs = candidateTeaching.find(
          (item) => item.skillId === mine.skillId
        )!;
        return {
          skillId: mine.skillId,
          skillName: mine.skill.name,
          proficiency: theirs.proficiency,
          verified: verifiedSkillIds.has(mine.skillId),
          endorsements: endorsementCounts.get(mine.skillId) ?? 0,
        };
      });

    const iCanTeachThem = myTeachingSkills
      .filter((mine) =>
        candidateLearning.some((theirs) => theirs.skillId === mine.skillId)
      )
      .map((mine) => ({
        skillId: mine.skillId,
        skillName: mine.skill.name,
        proficiency: mine.proficiency,
      }));

    // 2. Semantic / related skill affinity when exact matches are partial or missing
    const relatedMatches: Array<{
      mySkill: string;
      theirSkill: string;
      reason: string;
    }> = [];
    let semanticBonus = 0;

    for (const mine of myLearningSkills) {
      if (theyCanTeachMe.some((m) => m.skillId === mine.skillId)) continue;
      for (const theirs of candidateTeaching) {
        const affinity = computeSkillAffinity(mine.skill, theirs.skill);
        if (affinity.score >= 0.35 && affinity.reason) {
          semanticBonus = Math.max(semanticBonus, affinity.score);
          relatedMatches.push({
            mySkill: mine.skill.name,
            theirSkill: theirs.skill.name,
            reason: affinity.reason,
          });
        }
      }
    }

    // Skip candidates with zero exact and zero meaningful semantic skill overlap
    if (
      theyCanTeachMe.length === 0 &&
      iCanTeachThem.length === 0 &&
      relatedMatches.length === 0
    ) {
      continue;
    }

    // 3. Multi-factor AI Scoring (total up to 100)
    // A. Skill Synergy (0-50)
    const exactLearnRatio = myLearningSkills.length
      ? theyCanTeachMe.length / myLearningSkills.length
      : 0;
    const exactTeachRatio = myTeachingSkills.length
      ? iCanTeachThem.length / myTeachingSkills.length
      : 0;

    let skillSynergy = Math.round(exactLearnRatio * 28 + exactTeachRatio * 22);
    if (theyCanTeachMe.length === 0 && semanticBonus > 0) {
      skillSynergy += Math.round(semanticBonus * 18);
    } else if (relatedMatches.length > 0) {
      skillSynergy = Math.min(50, skillSynergy + 4);
    }
    if (theyCanTeachMe.length > 0 && iCanTeachThem.length > 0) {
      skillSynergy = Math.min(50, skillSynergy + 8); // Mutual swap bonus
    }

    // B. Proficiency Fit (0-18)
    let proficiencyFit = 0;
    if (theyCanTeachMe.length > 0) {
      const fitScores = theyCanTeachMe.map((match) => {
        const mine = myLearningSkills.find(
          (item) => item.skillId === match.skillId
        );
        const myRank = PROFICIENCY_RANK[mine?.proficiency ?? "BEGINNER"] ?? 1;
        const theirRank =
          PROFICIENCY_RANK[match.proficiency ?? "INTERMEDIATE"] ?? 2;
        if (theirRank > myRank) return 18;
        if (theirRank === myRank) return 12;
        return 6;
      });
      proficiencyFit = Math.round(
        fitScores.reduce((a, b) => a + b, 0) / fitScores.length
      );
    } else if (iCanTeachThem.length > 0) {
      proficiencyFit = 10;
    } else if (relatedMatches.length > 0) {
      proficiencyFit = 8;
    }

    // C. Schedule Overlap (0-14)
    const overlappingSlots = findOverlappingAvailability(
      currentUser.availabilities,
      candidate.availabilities
    );
    const scheduleOverlap =
      overlappingSlots.length >= 2
        ? 14
        : overlappingSlots.length === 1
          ? 10
          : candidate.availabilities.length > 0
            ? 3
            : 0;

    // D. Trust & Social Proof (0-12)
    const ratings = candidate.reviewsReceived.map((r) => r.rating);
    const averageRating = ratings.length
      ? Number(
          (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1)
        )
      : null;
    const completedSessions = candidate.sessionParticipations.length;
    const verifiedCount = theyCanTeachMe.filter((s) => s.verified).length;
    const totalEndorsements = theyCanTeachMe.reduce(
      (sum, s) => sum + s.endorsements,
      0
    );

    const trustScore = Math.min(
      12,
      (averageRating ? Math.round((averageRating / 5) * 5) : 0) +
        Math.min(3, completedSessions) +
        Math.min(2, verifiedCount * 2) +
        Math.min(2, totalEndorsements)
    );

    // E. Campus / Group Context Affinity (0-6)
    const sameCollege =
      Boolean(currentUser.college) &&
      currentUser.college?.toLowerCase() === candidate.college?.toLowerCase();
    const sharedGroups = candidate.groupMemberships.filter((gm) =>
      myGroupIds.has(gm.groupId)
    ).length;
    const contextAffinity = Math.min(
      6,
      (sameCollege ? 3 : 0) + (sharedGroups > 0 ? 3 : 0)
    );

    const matchScore = Math.min(
      99,
      Math.max(
        10,
        skillSynergy +
          proficiencyFit +
          scheduleOverlap +
          trustScore +
          contextAffinity
      )
    );

    const matchType: "MUTUAL" | "ONE_WAY" =
      theyCanTeachMe.length > 0 && iCanTeachThem.length > 0
        ? "MUTUAL"
        : "ONE_WAY";

    // Build human-readable AI reasons
    const matchReasons: string[] = [];
    if (matchType === "MUTUAL") {
      matchReasons.push(
        `Mutual swap: teaches ${theyCanTeachMe
          .map((s) => s.skillName)
          .join(", ")} & wants ${iCanTeachThem
          .map((s) => s.skillName)
          .join(", ")}`
      );
    } else if (theyCanTeachMe.length > 0) {
      matchReasons.push(
        `Can mentor you in ${theyCanTeachMe.map((s) => s.skillName).join(", ")}`
      );
    } else if (iCanTeachThem.length > 0) {
      matchReasons.push(
        `Wants to learn ${iCanTeachThem.map((s) => s.skillName).join(", ")} from you`
      );
    } else if (relatedMatches.length > 0) {
      matchReasons.push(relatedMatches[0].reason);
    }

    if (verifiedCount > 0) {
      matchReasons.push("Verified skill badge on matching topic");
    }
    if (averageRating !== null && averageRating >= 4.5) {
      matchReasons.push(`Top-rated mentor (${averageRating}★ across ${ratings.length} review${ratings.length > 1 ? "s" : ""})`);
    }
    if (overlappingSlots.length > 0) {
      matchReasons.push(
        `${overlappingSlots.length} overlapping weekly availability window${
          overlappingSlots.length > 1 ? "s" : ""
        }`
      );
    }
    if (sameCollege) {
      matchReasons.push(`Same campus (${candidate.college})`);
    }

    const aiSummary =
      matchReasons.slice(0, 2).join(" · ") ||
      "Complementary learning profile in the SkillSwap community.";

    results.push({
      user: {
        userId: candidate.userId,
        name: candidate.name,
        bio: candidate.bio,
        college: candidate.college,
        department: candidate.department,
        profilePicture: candidate.profilePicture,
      },
      matchScore,
      matchType,
      theyCanTeachMe,
      iCanTeachThem,
      relatedMatches: relatedMatches.slice(0, 3),
      compatibilityBreakdown: {
        skillSynergy,
        proficiencyFit,
        scheduleOverlap,
        trustScore,
        contextAffinity,
      },
      overlappingSlots,
      averageRating,
      reviewCount: ratings.length,
      completedSessions,
      connectionStatus,
      matchReasons,
      aiSummary,
    });
  }

  const filtered = results.filter((item) =>
    type === "MUTUAL" ? item.matchType === "MUTUAL" : item.matchScore > 0
  );

  filtered.sort((a, b) => b.matchScore - a.matchScore);

  return options.limit ? filtered.slice(0, options.limit) : filtered;
}

/**
 * Backward-compatible wrapper used by /api/matching.
 */
export async function getSkillMatchesService(
  userId: string,
  type: "ALL" | "MUTUAL" = "ALL"
) {
  return getSmartSkillMatchesService(userId, { type });
}
