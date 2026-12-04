"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PROFICIENCY_RANK = void 0;
exports.computeSkillAffinity = computeSkillAffinity;
exports.PROFICIENCY_RANK = {
    BEGINNER: 1,
    INTERMEDIATE: 2,
    ADVANCED: 3,
};
function computeSkillAffinity(skillA, skillB) {
    const nameA = skillA.name.toLowerCase();
    const nameB = skillB.name.toLowerCase();
    if (nameA === nameB) {
        return { score: 1, reason: "Same skill" };
    }
    const categoryA = skillA.category?.toLowerCase();
    const categoryB = skillB.category?.toLowerCase();
    let score = 0;
    const reasons = [];
    if (categoryA && categoryB && categoryA === categoryB) {
        score += 0.35;
        reasons.push(`Both skills belong to the ${skillA.category} category`);
    }
    const getWords = (text) => new Set(text
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((word) => word.length > 2));
    const wordsA = getWords(`${skillA.name} ${skillA.description ?? ""}`);
    const wordsB = getWords(`${skillB.name} ${skillB.description ?? ""}`);
    const commonWords = [...wordsA].filter((word) => wordsB.has(word));
    if (commonWords.length > 0) {
        const similarity = commonWords.length / new Set([...wordsA, ...wordsB]).size;
        score += Math.min(0.65, similarity * 1.5);
        reasons.push(`Related topics: ${commonWords.join(", ")}`);
    }
    score = Math.min(1, score);
    return {
        score,
        reason: reasons.length > 0 ? reasons.join("; ") : null,
    };
}
