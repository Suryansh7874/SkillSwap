"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSmartSessionRecommendationsService = getSmartSessionRecommendationsService;
const database_1 = __importDefault(require("../../config/database"));
const matching_service_1 = require("../matching.service");
const aiProvider_1 = require("./aiProvider");
const UTC_DAYS = [
    "SUNDAY",
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
];
function getUtcDayName(date) {
    return UTC_DAYS[date.getUTCDay()];
}
function toMinutes(hhmm) {
    const [h, m] = hhmm.split(":").map(Number);
    return h * 60 + m;
}
function hasSessionConflict(sessions, start, end) {
    return sessions.some((s) => {
        const existingEnd = new Date(s.scheduledAt.getTime() + s.durationMinutes * 60000);
        return s.scheduledAt < end && existingEnd > start;
    });
}
function findNextConflictFreeSlot(slots, mySessions, theirSessions, preferredDurationMinutes) {
    if (!slots.length)
        return null;
    const now = new Date();
    // Start checking at least 2 hours from now
    const earliestAllowed = new Date(now.getTime() + 2 * 60 * 60000);
    for (let dayOffset = 0; dayOffset < 14; dayOffset++) {
        const candidateDay = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + dayOffset, 0, 0, 0, 0));
        const dayName = getUtcDayName(candidateDay);
        const daySlots = slots.filter((s) => s.dayOfWeek === dayName);
        for (const slot of daySlots) {
            const slotStartMin = toMinutes(slot.startTime);
            const slotEndMin = toMinutes(slot.endTime);
            const maxDuration = slotEndMin - slotStartMin;
            if (maxDuration < 30)
                continue;
            const duration = Math.min(preferredDurationMinutes, maxDuration);
            // Step in 30-minute increments inside the slot
            for (let startMin = slotStartMin; startMin + duration <= slotEndMin; startMin += 30) {
                const start = new Date(Date.UTC(candidateDay.getUTCFullYear(), candidateDay.getUTCMonth(), candidateDay.getUTCDate(), Math.floor(startMin / 60), startMin % 60, 0, 0));
                const end = new Date(start.getTime() + duration * 60000);
                // Must be in the future and not cross UTC midnight
                if (start <= earliestAllowed)
                    continue;
                if (start.toISOString().slice(0, 10) !== end.toISOString().slice(0, 10)) {
                    continue;
                }
                if (!hasSessionConflict(mySessions, start, end) &&
                    !hasSessionConflict(theirSessions, start, end)) {
                    return {
                        scheduledAt: start.toISOString(),
                        durationMinutes: duration,
                        dayOfWeek: dayName,
                        utcWindow: `${slot.startTime}–${slot.endTime} UTC`,
                    };
                }
            }
        }
    }
    return null;
}
async function getSmartSessionRecommendationsService(userId) {
    const currentUser = await database_1.default.user.findUnique({
        where: { userId },
        include: {
            userSkills: { include: { skill: true } },
            availabilities: true,
            learningProgress: {
                include: {
                    skill: true,
                    milestones: {
                        where: { status: "PENDING" },
                        orderBy: { createdAt: "asc" },
                    },
                },
            },
            sentConnections: {
                where: { status: "ACCEPTED" },
                include: {
                    receiver: {
                        select: {
                            userId: true,
                            name: true,
                            college: true,
                            department: true,
                            profilePicture: true,
                            accountStatus: true,
                            userSkills: { include: { skill: true } },
                            availabilities: true,
                            reviewsReceived: { select: { rating: true } },
                        },
                    },
                },
            },
            receivedConnections: {
                where: { status: "ACCEPTED" },
                include: {
                    sender: {
                        select: {
                            userId: true,
                            name: true,
                            college: true,
                            department: true,
                            profilePicture: true,
                            accountStatus: true,
                            userSkills: { include: { skill: true } },
                            availabilities: true,
                            reviewsReceived: { select: { rating: true } },
                        },
                    },
                },
            },
        },
    });
    if (!currentUser) {
        throw new Error("User not found");
    }
    const now = new Date();
    const myScheduledSessions = await database_1.default.learningSession.findMany({
        where: {
            status: "SCHEDULED",
            scheduledAt: { gte: new Date(now.getTime() - 4 * 60 * 60000) },
            participants: {
                some: {
                    userId,
                    status: { in: ["ACCEPTED", "INVITED"] },
                },
            },
        },
        select: {
            scheduledAt: true,
            durationMinutes: true,
            participants: { select: { userId: true } },
        },
    });
    const myLearnSkills = currentUser.userSkills.filter((s) => s.skillType === "LEARN");
    const myTeachSkills = currentUser.userSkills.filter((s) => s.skillType === "TEACH");
    // Deduplicate accepted partners
    const connectedPartnersMap = new Map();
    for (const conn of currentUser.sentConnections) {
        if (conn.receiver.accountStatus === "ACTIVE") {
            connectedPartnersMap.set(conn.receiver.userId, conn.receiver);
        }
    }
    for (const conn of currentUser.receivedConnections) {
        if (conn.sender.accountStatus === "ACTIVE") {
            connectedPartnersMap.set(conn.sender.userId, conn.sender);
        }
    }
    const recommendations = [];
    const connectedPartners = Array.from(connectedPartnersMap.values());
    // Fetch scheduled sessions for all connected partners in one query
    const partnerIds = connectedPartners.map((p) => p.userId);
    const partnerSessionsAll = partnerIds.length
        ? await database_1.default.learningSession.findMany({
            where: {
                status: "SCHEDULED",
                scheduledAt: { gte: new Date(now.getTime() - 4 * 60 * 60000) },
                participants: {
                    some: {
                        userId: { in: partnerIds },
                        status: { in: ["ACCEPTED", "INVITED"] },
                    },
                },
            },
            select: {
                scheduledAt: true,
                durationMinutes: true,
                participants: {
                    select: { userId: true, status: true },
                },
            },
        })
        : [];
    for (const partner of connectedPartners) {
        const theirTeach = partner.userSkills.filter((s) => s.skillType === "TEACH");
        const theirLearn = partner.userSkills.filter((s) => s.skillType === "LEARN");
        const theyCanTeachMe = myLearnSkills.filter((mine) => theirTeach.some((theirs) => theirs.skillId === mine.skillId));
        const iCanTeachThem = myTeachSkills.filter((mine) => theirLearn.some((theirs) => theirs.skillId === mine.skillId));
        const mutualOverlaps = (0, matching_service_1.findOverlappingAvailability)(currentUser.availabilities, partner.availabilities);
        const hasMutualAvailability = mutualOverlaps.length > 0;
        const candidateSlots = hasMutualAvailability
            ? mutualOverlaps
            : currentUser.availabilities;
        const partnerSessions = partnerSessionsAll.filter((s) => s.participants.some((p) => p.userId === partner.userId &&
            (p.status === "ACCEPTED" || p.status === "INVITED")));
        // Count existing upcoming sessions with this partner
        const existingUpcomingWithPartner = myScheduledSessions.filter((s) => s.participants.some((p) => p.userId === partner.userId)).length;
        // Pick focus skill & active learning milestone if available
        const primaryLearnMatch = theyCanTeachMe[0];
        const primaryTeachMatch = iCanTeachThem[0];
        const activeGoalForSkill = primaryLearnMatch
            ? currentUser.learningProgress.find((lp) => lp.skillId === primaryLearnMatch.skillId)
            : currentUser.learningProgress[0];
        const nextMilestone = activeGoalForSkill?.milestones?.[0];
        let swapType = "CO_STUDY";
        let focusSkill = primaryLearnMatch?.skill.name ||
            primaryTeachMatch?.skill.name ||
            theirTeach[0]?.skill.name ||
            myLearnSkills[0]?.skill.name ||
            "Peer Skill Exchange";
        let title = `${focusSkill} Deep-Dive Session`;
        let description = `Collaborative 1-on-1 session with ${partner.name} to exchange practical feedback and hands-on practice.`;
        if (primaryLearnMatch && primaryTeachMatch) {
            swapType = "MUTUAL_SWAP";
            focusSkill = `${primaryLearnMatch.skill.name} ↔ ${primaryTeachMatch.skill.name}`;
            title = nextMilestone
                ? `${primaryLearnMatch.skill.name}: ${nextMilestone.title}`
                : `${primaryLearnMatch.skill.name} & ${primaryTeachMatch.skill.name} Swap`;
            description = nextMilestone
                ? `Work through your milestone "${nextMilestone.title}" with ${partner.name}, plus a 20-min ${primaryTeachMatch.skill.name} Q&A in return.`
                : `30 min learning ${primaryLearnMatch.skill.name} from ${partner.name} + 30 min sharing ${primaryTeachMatch.skill.name} tips.`;
        }
        else if (primaryLearnMatch) {
            swapType = "LEARN_FROM_PEER";
            title = nextMilestone
                ? `${primaryLearnMatch.skill.name}: ${nextMilestone.title}`
                : `${primaryLearnMatch.skill.name} Mentorship Session`;
            description = nextMilestone
                ? `Guided practice with ${partner.name} targeting your next roadmap milestone: "${nextMilestone.title}".`
                : `Hands-on walkthrough and Q&A on ${primaryLearnMatch.skill.name} with ${partner.name}.`;
        }
        else if (primaryTeachMatch) {
            swapType = "TEACH_PEER";
            title = `${primaryTeachMatch.skill.name} Coaching Session`;
            description = `Help ${partner.name} level up in ${primaryTeachMatch.skill.name} with live examples and feedback.`;
        }
        const preferredDuration = swapType === "MUTUAL_SWAP" ? 60 : 45;
        const recommendedSlot = findNextConflictFreeSlot(candidateSlots, myScheduledSessions, partnerSessions, preferredDuration);
        const sameCollege = Boolean(currentUser.college) &&
            currentUser.college?.toLowerCase() === partner.college?.toLowerCase();
        const suggestedMode = sameCollege
            ? "OFFLINE"
            : "ONLINE";
        let fitScore = 55;
        if (swapType === "MUTUAL_SWAP")
            fitScore += 22;
        else if (swapType === "LEARN_FROM_PEER")
            fitScore += 16;
        else if (swapType === "TEACH_PEER")
            fitScore += 12;
        if (hasMutualAvailability && recommendedSlot)
            fitScore += 15;
        else if (recommendedSlot)
            fitScore += 7;
        if (nextMilestone)
            fitScore += 6;
        if (existingUpcomingWithPartner > 0)
            fitScore -= 6;
        const reasons = [];
        if (swapType === "MUTUAL_SWAP") {
            reasons.push("Mutual skill swap opportunity");
        }
        else if (swapType === "LEARN_FROM_PEER") {
            reasons.push(`${partner.name} teaches ${primaryLearnMatch.skill.name}`);
        }
        else if (swapType === "TEACH_PEER") {
            reasons.push(`${partner.name} wants to learn ${primaryTeachMatch.skill.name}`);
        }
        if (nextMilestone) {
            reasons.push(`Advances roadmap milestone: "${nextMilestone.title}"`);
        }
        if (hasMutualAvailability && recommendedSlot) {
            reasons.push(`Mutual availability on ${recommendedSlot.dayOfWeek.toLowerCase()} (${recommendedSlot.utcWindow}) with no conflicts`);
        }
        else if (recommendedSlot) {
            reasons.push(`Fits your open ${recommendedSlot.dayOfWeek.toLowerCase()} slot (confirm time with ${partner.name})`);
        }
        else if (currentUser.availabilities.length === 0) {
            reasons.push("Add your weekly availability to auto-pick a conflict-free time");
        }
        else {
            reasons.push("No mutual slot found this week — coordinate a custom time");
        }
        if (sameCollege) {
            reasons.push(`Both at ${partner.college} (in-person option works too)`);
        }
        recommendations.push({
            id: `session-rec-${partner.userId}`,
            partner: {
                userId: partner.userId,
                name: partner.name,
                college: partner.college,
                department: partner.department,
                profilePicture: partner.profilePicture,
            },
            canScheduleNow: Boolean(recommendedSlot),
            requiresConnection: false,
            title: title.slice(0, 100),
            description,
            focusSkill,
            swapType,
            recommendedSlot,
            hasMutualAvailability,
            suggestedMode,
            fitScore: Math.min(99, Math.max(40, fitScore)),
            reasons,
        });
    }
    // If user has fewer than 3 recommendations from connections, suggest connecting with top smart matches
    if (recommendations.length < 3) {
        const topMatches = await (0, matching_service_1.getSmartSkillMatchesService)(userId, {
            type: "ALL",
            limit: 3 - recommendations.length,
            excludeConnected: true,
        });
        for (const match of topMatches) {
            const primaryTeach = match.theyCanTeachMe[0];
            const primaryLearn = match.iCanTeachThem[0];
            const focusSkill = primaryTeach?.skillName ||
                primaryLearn?.skillName ||
                match.relatedMatches[0]?.theirSkill ||
                "Skill Exchange";
            const candidateSlots = match.overlappingSlots.length
                ? match.overlappingSlots
                : currentUser.availabilities;
            const slotPreview = findNextConflictFreeSlot(candidateSlots, myScheduledSessions, [], 60);
            recommendations.push({
                id: `session-rec-prospect-${match.user.userId}`,
                partner: {
                    userId: match.user.userId,
                    name: match.user.name,
                    college: match.user.college,
                    department: match.user.department,
                    profilePicture: match.user.profilePicture,
                },
                canScheduleNow: false,
                requiresConnection: true,
                title: primaryTeach && primaryLearn
                    ? `${primaryTeach.skillName} ↔ ${primaryLearn.skillName} Intro Swap`
                    : `${focusSkill} Intro Learning Session`,
                description: `Connect with ${match.user.name} first (${match.matchScore}% match), then book a ${focusSkill} session.`,
                focusSkill,
                swapType: match.matchType === "MUTUAL" ? "MUTUAL_SWAP" : "LEARN_FROM_PEER",
                recommendedSlot: slotPreview,
                hasMutualAvailability: match.overlappingSlots.length > 0,
                suggestedMode: currentUser.college &&
                    currentUser.college.toLowerCase() ===
                        match.user.college?.toLowerCase()
                    ? "OFFLINE"
                    : "ONLINE",
                fitScore: match.matchScore,
                reasons: [
                    "Connect first to unlock direct session scheduling",
                    ...match.matchReasons.slice(0, 2),
                ],
            });
        }
    }
    recommendations.sort((a, b) => {
        if (a.requiresConnection !== b.requiresConnection) {
            return a.requiresConnection ? 1 : -1;
        }
        return b.fitScore - a.fitScore;
    });
    // Optional AI coaching note
    const fallbackCoachNote = () => ({
        summary: currentUser.availabilities.length === 0
            ? "Add your weekly availability slots so Smart Session Recommendations can lock in conflict-free times with your connections."
            : recommendations.some((r) => r.canScheduleNow)
                ? "We matched your active learning goals, peer skills, and conflict-free calendar windows into ready-to-book sessions."
                : "Connect with recommended peers or expand your availability to unlock instant conflict-free session booking.",
    });
    const aiNote = await (0, aiProvider_1.generateStructuredJSON)(JSON.stringify({
        availabilityCount: currentUser.availabilities.length,
        connectedCount: connectedPartners.length,
        recommendationsCount: recommendations.length,
        topTitle: recommendations[0]?.title ?? null,
    }), `Return strictly JSON: {"summary": "1 concise sentence advising the student on their next learning session"}`, fallbackCoachNote);
    return {
        source: aiNote.source,
        summary: aiNote.data.summary,
        availabilityRequired: currentUser.availabilities.length === 0,
        recommendations,
    };
}
