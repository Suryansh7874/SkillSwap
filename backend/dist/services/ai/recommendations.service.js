"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPersonalizedRecommendationsService = getPersonalizedRecommendationsService;
const database_1 = __importDefault(require("../../config/database"));
const aiProvider_1 = require("./aiProvider");
const matching_service_1 = require("../matching.service");
async function getPersonalizedRecommendationsService(userId) {
    const user = await database_1.default.user.findUnique({
        where: { userId },
        include: {
            userSkills: { include: { skill: true } },
            availabilities: true,
            learningProgress: {
                include: {
                    skill: true,
                    milestones: true,
                },
            },
            groupMemberships: {
                select: { groupId: true, status: true },
            },
            submissions: {
                select: { assignmentId: true },
            },
            receivedConnections: {
                where: { status: "PENDING" },
                select: { connectionId: true },
            },
            verificationRequests: {
                where: { status: "APPROVED" },
                select: { skillId: true },
            },
            sessionParticipations: {
                where: { status: "INVITED" },
                select: { sessionId: true },
            },
        },
    });
    if (!user) {
        throw new Error("User not found");
    }
    const mySkillIds = new Set(user.userSkills.map((us) => us.skillId));
    const mySkillNames = new Set(user.userSkills.map((us) => (0, aiProvider_1.normalizeSkillName)(us.skill.name)));
    const myTeachSkills = user.userSkills.filter((us) => us.skillType === "TEACH");
    const myLearnSkills = user.userSkills.filter((us) => us.skillType === "LEARN");
    // 1. Fetch community skills, groups, assignments, and smart matches in parallel
    const [allSkills, activeGroups, activeAssignments, smartMatches] = await Promise.all([
        database_1.default.skill.findMany({
            include: {
                userSkills: {
                    select: { skillType: true, userId: true },
                },
            },
        }),
        database_1.default.learningGroup.findMany({
            where: { status: "ACTIVE" },
            include: {
                members: {
                    where: { status: "ACCEPTED" },
                    select: { userId: true },
                },
            },
        }),
        database_1.default.assignment.findMany({
            where: {
                status: "ACTIVE",
                creatorId: { not: userId },
            },
            include: {
                skill: true,
                creator: { select: { name: true } },
            },
        }),
        (0, matching_service_1.getSmartSkillMatchesService)(userId, {
            type: "ALL",
            limit: 4,
            excludeConnected: true,
        }),
    ]);
    // 2. Compute Recommended Skills to Learn Next
    const skillByNormName = new Map(allSkills.map((s) => [(0, aiProvider_1.normalizeSkillName)(s.name), s]));
    const candidateSkillMap = new Map();
    // A. Graph-driven next skills based on what user teaches/learns
    for (const userSkill of user.userSkills) {
        const graphKey = (0, aiProvider_1.findSkillGraphKey)(userSkill.skill.name);
        if (!graphKey)
            continue;
        const node = aiProvider_1.SKILL_GRAPH[graphKey];
        for (const nextName of node.nextSkills) {
            const norm = (0, aiProvider_1.normalizeSkillName)(nextName);
            if (mySkillNames.has(norm))
                continue;
            const catalogSkill = skillByNormName.get(norm);
            const mentors = catalogSkill
                ? catalogSkill.userSkills.filter((us) => us.skillType === "TEACH" && us.userId !== userId).length
                : 0;
            const learners = catalogSkill
                ? catalogSkill.userSkills.filter((us) => us.skillType === "LEARN" && us.userId !== userId).length
                : 0;
            const baseScore = userSkill.skillType === "TEACH" ? 86 : 78;
            const communityBonus = Math.min(12, mentors * 5 + learners * 2);
            const score = Math.min(98, baseScore + communityBonus);
            const existing = candidateSkillMap.get(norm);
            const reason = userSkill.skillType === "TEACH"
                ? `Natural next step building on your ${userSkill.skill.name} expertise`
                : `Pairs closely with your ${userSkill.skill.name} learning goal`;
            if (!existing || existing.confidenceScore < score) {
                candidateSkillMap.set(norm, {
                    skillId: catalogSkill?.skillId ?? null,
                    name: catalogSkill?.name ?? nextName,
                    category: catalogSkill?.category ?? node.category,
                    confidenceScore: score,
                    reason,
                    availableMentorsCount: mentors,
                    learnersCount: learners,
                    alreadyInCatalog: Boolean(catalogSkill),
                });
            }
        }
    }
    // B. Community-available skills with active mentors in user's domains
    for (const skill of allSkills) {
        if (mySkillIds.has(skill.skillId))
            continue;
        const norm = (0, aiProvider_1.normalizeSkillName)(skill.name);
        if (candidateSkillMap.has(norm))
            continue;
        const mentors = skill.userSkills.filter((us) => us.skillType === "TEACH" && us.userId !== userId).length;
        const learners = skill.userSkills.filter((us) => us.skillType === "LEARN" && us.userId !== userId).length;
        if (mentors === 0 && learners === 0)
            continue;
        let bestAffinity = 0;
        let affinityReason = `${mentors} peer mentor${mentors === 1 ? "" : "s"} actively teaching ${skill.name}`;
        for (const us of user.userSkills) {
            const aff = (0, aiProvider_1.computeSkillAffinity)(us.skill, skill);
            if (aff.score > bestAffinity) {
                bestAffinity = aff.score;
                if (aff.reason) {
                    affinityReason = `${aff.reason} · ${mentors} mentor${mentors === 1 ? "" : "s"} available`;
                }
            }
        }
        const score = Math.min(95, Math.round(52 + bestAffinity * 28 + Math.min(15, mentors * 6)));
        candidateSkillMap.set(norm, {
            skillId: skill.skillId,
            name: skill.name,
            category: skill.category ?? "General",
            confidenceScore: score,
            reason: affinityReason,
            availableMentorsCount: mentors,
            learnersCount: learners,
            alreadyInCatalog: true,
        });
    }
    const recommendedSkills = Array.from(candidateSkillMap.values())
        .sort((a, b) => b.confidenceScore - a.confidenceScore)
        .slice(0, 5);
    // 3. Recommended Learning Groups
    const joinedGroupIds = new Set(user.groupMemberships.map((gm) => gm.groupId));
    const recommendedGroups = activeGroups
        .filter((group) => !joinedGroupIds.has(group.groupId))
        .map((group) => {
        let score = 45 + Math.min(15, group.members.length * 4);
        const reasons = [];
        for (const us of user.userSkills) {
            const text = `${group.name} ${group.description} ${group.category ?? ""}`.toLowerCase();
            if (text.includes(us.skill.name.toLowerCase())) {
                score += 25;
                reasons.push(`Matches your ${us.skill.name} skill`);
                break;
            }
            if (us.skill.category &&
                group.category &&
                us.skill.category.toLowerCase() === group.category.toLowerCase()) {
                score += 18;
                reasons.push(`Aligned with ${group.category}`);
                break;
            }
        }
        if (reasons.length === 0) {
            reasons.push(`Active peer community (${group.members.length} member${group.members.length === 1 ? "" : "s"})`);
        }
        return {
            groupId: group.groupId,
            name: group.name,
            description: group.description,
            category: group.category,
            memberCount: group.members.length,
            relevanceScore: Math.min(98, score),
            reason: reasons[0],
        };
    })
        .sort((a, b) => b.relevanceScore - a.relevanceScore)
        .slice(0, 4);
    // 4. Recommended Assignments
    const submittedIds = new Set(user.submissions.map((s) => s.assignmentId));
    const recommendedAssignments = activeAssignments
        .filter((assignment) => !submittedIds.has(assignment.assignmentId))
        .map((assignment) => {
        let score = 50;
        let reason = `Hands-on practice in ${assignment.skill.name}`;
        const learningMatch = myLearnSkills.find((ls) => ls.skillId === assignment.skillId);
        if (learningMatch) {
            score = 94;
            reason = `Directly builds your active learning goal: ${assignment.skill.name}`;
        }
        else {
            for (const ls of myLearnSkills) {
                const aff = (0, aiProvider_1.computeSkillAffinity)(ls.skill, assignment.skill);
                if (aff.score >= 0.35) {
                    score = Math.max(score, Math.round(62 + aff.score * 25));
                    reason = `Reinforces your ${ls.skill.name} track`;
                }
            }
        }
        return {
            assignmentId: assignment.assignmentId,
            title: assignment.title,
            description: assignment.description,
            skillName: assignment.skill.name,
            creatorName: assignment.creator.name,
            deadline: assignment.deadline,
            relevanceScore: score,
            reason,
        };
    })
        .sort((a, b) => b.relevanceScore - a.relevanceScore)
        .slice(0, 4);
    // 5. Next Best Actions (Personalized Growth Nudges)
    const nextBestActions = [];
    if (myLearnSkills.length === 0 || myTeachSkills.length === 0) {
        nextBestActions.push({
            id: "complete-skill-profile",
            priority: "HIGH",
            title: "Balance your Teach & Learn skills",
            description: myLearnSkills.length === 0
                ? "Add at least one skill you want to learn so AI matching can find mentors for you."
                : "Add a skill you can teach to unlock mutual 1-on-1 skill swaps.",
            targetTab: "overview",
            ctaLabel: "Update My Skills",
        });
    }
    if (user.availabilities.length === 0) {
        nextBestActions.push({
            id: "set-availability",
            priority: "HIGH",
            title: "Set your weekly availability",
            description: "Adding your free hours unlocks Smart Session Recommendations and instant peer scheduling.",
            targetTab: "sessions",
            ctaLabel: "Add Availability",
        });
    }
    if (user.receivedConnections.length > 0) {
        nextBestActions.push({
            id: "pending-connections",
            priority: "HIGH",
            title: `Review ${user.receivedConnections.length} pending connection request${user.receivedConnections.length > 1 ? "s" : ""}`,
            description: "Accepting peer requests lets you message and schedule learning sessions together.",
            targetTab: "connections",
            ctaLabel: "Review Requests",
        });
    }
    if (user.sessionParticipations.length > 0) {
        nextBestActions.push({
            id: "session-invites",
            priority: "HIGH",
            title: `Respond to ${user.sessionParticipations.length} session invitation${user.sessionParticipations.length > 1 ? "s" : ""}`,
            description: "You have waiting learning session invites from your peers.",
            targetTab: "sessions",
            ctaLabel: "View Invites",
        });
    }
    const stalledProgress = user.learningProgress.find((p) => p.status !== "COMPLETED" && p.progressPercentage < 100);
    if (stalledProgress) {
        const pendingMilestone = stalledProgress.milestones.find((m) => m.status === "PENDING");
        nextBestActions.push({
            id: `progress-${stalledProgress.progressId}`,
            priority: "MEDIUM",
            title: `Continue your ${stalledProgress.skill.name} roadmap (${stalledProgress.progressPercentage}%)`,
            description: pendingMilestone
                ? `Next milestone: "${pendingMilestone.title}"`
                : `Keep building momentum toward "${stalledProgress.learningGoal}"`,
            targetTab: "ai-coach",
            ctaLabel: "Open Roadmap",
        });
    }
    else if (myLearnSkills.length > 0) {
        nextBestActions.push({
            id: "generate-first-roadmap",
            priority: "MEDIUM",
            title: `Generate an AI roadmap for ${myLearnSkills[0].skill.name}`,
            description: "Turn your learning goal into a structured week-by-week milestone plan.",
            targetTab: "ai-coach",
            ctaLabel: "Build Roadmap",
        });
    }
    if (myTeachSkills.length > 0 && user.verificationRequests.length === 0) {
        nextBestActions.push({
            id: "verify-skill",
            priority: "LOW",
            title: "Boost credibility with skill verification",
            description: "Verified teachers rank higher in Smart Skill Matching and get more swap invites.",
            targetTab: "profile",
            ctaLabel: "View Profile",
        });
    }
    // Optional LLM headline/coaching insight enrichment
    const fallbackInsight = () => ({
        headline: myLearnSkills.length > 0
            ? `Focused on mastering ${myLearnSkills
                .map((s) => s.skill.name)
                .slice(0, 2)
                .join(" & ")}`
            : "Ready to shape your personalized SkillSwap path",
        coachTip: smartMatches.length > 0
            ? `You have ${smartMatches.length} high-fit peer match${smartMatches.length > 1 ? "es" : ""} waiting — pairing structured roadmap milestones with 1-on-1 swap sessions accelerates retention.`
            : "Add both teaching and learning skills to unlock mutual peer swaps and tailored session slots.",
    });
    const aiInsightResult = await (0, aiProvider_1.generateStructuredJSON)(JSON.stringify({
        name: user.name,
        teaches: myTeachSkills.map((s) => `${s.skill.name} (${s.proficiency ?? "unspecified"})`),
        learns: myLearnSkills.map((s) => `${s.skill.name} (${s.proficiency ?? "unspecified"})`),
        activeRoadmaps: user.learningProgress.map((p) => ({
            skill: p.skill.name,
            progress: p.progressPercentage,
        })),
        topRecommendations: recommendedSkills.slice(0, 3).map((s) => s.name),
    }), `You are SkillSwap AI Coach. Return strictly JSON: {"headline": string (max 12 words), "coachTip": string (max 32 words, practical & encouraging)}.`, fallbackInsight);
    return {
        source: aiInsightResult.source,
        generatedAt: new Date().toISOString(),
        profileInsights: {
            headline: aiInsightResult.data.headline,
            coachTip: aiInsightResult.data.coachTip,
            teachSkillsCount: myTeachSkills.length,
            learnSkillsCount: myLearnSkills.length,
            activeGoalsCount: user.learningProgress.length,
            availabilityCount: user.availabilities.length,
        },
        recommendedSkills,
        recommendedPeers: smartMatches,
        recommendedGroups,
        recommendedAssignments,
        nextBestActions: nextBestActions.slice(0, 5),
    };
}
