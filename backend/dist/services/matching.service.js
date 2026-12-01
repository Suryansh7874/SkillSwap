"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSkillMatchesService = getSkillMatchesService;
const database_1 = __importDefault(require("../config/database"));
async function getSkillMatchesService(userId, type = "ALL") {
    // Get the current student's teaching and learning skills.
    const currentUser = await database_1.default.user.findUnique({
        where: { userId },
        include: {
            userSkills: {
                include: { skill: true },
            },
        },
    });
    if (!currentUser)
        throw new Error("User not found");
    const myLearningSkills = currentUser.userSkills.filter((item) => item.skillType === "LEARN");
    const myTeachingSkills = currentUser.userSkills.filter((item) => item.skillType === "TEACH");
    if (!myLearningSkills.length && !myTeachingSkills.length) {
        return [];
    }
    const learningIds = myLearningSkills.map((item) => item.skillId);
    const teachingIds = myTeachingSkills.map((item) => item.skillId);
    const relevantSkillIds = [...new Set([
            ...learningIds,
            ...teachingIds,
        ])];
    // Find other students who have at least one relevant skill.
    const candidates = await database_1.default.user.findMany({
        where: {
            userId: { not: userId },
            accountStatus: "ACTIVE",
            userSkills: {
                some: {
                    skillId: { in: relevantSkillIds },
                },
            },
        },
        select: {
            userId: true,
            name: true,
            bio: true,
            profilePicture: true,
            userSkills: {
                include: { skill: true },
            },
        },
    });
    const results = candidates.map((candidate) => {
        const candidateTeaching = candidate.userSkills.filter((item) => item.skillType === "TEACH");
        const candidateLearning = candidate.userSkills.filter((item) => item.skillType === "LEARN");
        // Skills the candidate teaches that I want to learn.
        const theyCanTeachMe = myLearningSkills
            .filter((mine) => candidateTeaching.some((theirSkill) => theirSkill.skillId === mine.skillId))
            .map((item) => item.skill);
        // Skills I teach that the candidate wants to learn.
        const iCanTeachThem = myTeachingSkills
            .filter((mine) => candidateLearning.some((theirSkill) => theirSkill.skillId === mine.skillId))
            .map((item) => item.skill);
        const learnScore = myLearningSkills.length
            ? (theyCanTeachMe.length / myLearningSkills.length) * 50
            : 0;
        const teachScore = myTeachingSkills.length
            ? (iCanTeachThem.length / myTeachingSkills.length) * 50
            : 0;
        const score = Math.round(learnScore + teachScore);
        return {
            user: {
                userId: candidate.userId,
                name: candidate.name,
                bio: candidate.bio,
                profilePicture: candidate.profilePicture,
            },
            matchScore: score,
            matchType: theyCanTeachMe.length > 0 && iCanTeachThem.length > 0
                ? "MUTUAL"
                : "ONE_WAY",
            theyCanTeachMe,
            iCanTeachThem,
        };
    });
    return results
        .filter((item) => type === "MUTUAL"
        ? item.matchType === "MUTUAL"
        : item.matchScore > 0)
        .sort((a, b) => b.matchScore - a.matchScore);
}
