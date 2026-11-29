"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.discoverSkillsService = exports.deleteMySkillService = exports.getMySkillsService = exports.addSkillService = void 0;
const database_1 = __importDefault(require("../config/database"));
const addSkillService = async (userId, skillData) => {
    const { name, category, skillType, proficiency } = skillData;
    // 1. Find existing skill, ignoring case
    const existingSkill = await database_1.default.skill.findFirst({
        where: {
            name: {
                equals: name,
                mode: "insensitive",
            },
        },
    });
    // 2. Reuse existing skill or create a new one
    const skill = existingSkill
        ? existingSkill
        : await database_1.default.skill.create({
            data: {
                name,
                category,
            },
        });
    // 3. Check whether user already has this skill type
    const existingUserSkill = await database_1.default.userSkill.findUnique({
        where: {
            userId_skillId_skillType: {
                userId,
                skillId: skill.skillId,
                skillType,
            },
        },
    });
    if (existingUserSkill) {
        throw new Error("You have already added this skill");
    }
    // 4. Connect skill to authenticated user
    const userSkill = await database_1.default.userSkill.create({
        data: {
            userId,
            skillId: skill.skillId,
            skillType,
            proficiency,
        },
        include: {
            skill: true,
        },
    });
    return userSkill;
};
exports.addSkillService = addSkillService;
// Get all skills belonging to a user
const getMySkillsService = async (userId) => {
    const skills = await database_1.default.userSkill.findMany({
        where: {
            userId,
        },
        include: {
            skill: true,
        },
        orderBy: {
            createdAt: "desc",
        },
    });
    return skills;
};
exports.getMySkillsService = getMySkillsService;
// Remove a skill from a user's profile
const deleteMySkillService = async (userId, userSkillId) => {
    // Check whether this skill belongs to the logged-in user
    const existingUserSkill = await database_1.default.userSkill.findFirst({
        where: {
            userSkillId,
            userId,
        },
    });
    if (!existingUserSkill) {
        throw new Error("Skill not found in your profile");
    }
    // Delete only the UserSkill relation
    await database_1.default.userSkill.delete({
        where: {
            userSkillId,
        },
    });
    return true;
};
exports.deleteMySkillService = deleteMySkillService;
const discoverSkillsService = async (currentUserId, filters) => {
    const { search, category, skillType, proficiency, page, limit } = filters;
    const where = {
        // Don't show the current user's own skills
        userId: { not: currentUserId },
        ...(skillType && { skillType }),
        ...(proficiency && { proficiency }),
        // Filter through the related Skill table
        ...((search || category) && {
            skill: {
                is: {
                    ...(search && {
                        name: { contains: search, mode: "insensitive" },
                    }),
                    ...(category && {
                        category: { contains: category, mode: "insensitive" },
                    }),
                },
            },
        }),
    };
    const [skills, total] = await Promise.all([
        database_1.default.userSkill.findMany({
            where,
            include: {
                skill: true,
                user: {
                    select: {
                        userId: true,
                        name: true,
                        college: true,
                        department: true,
                        bio: true,
                        profilePicture: true,
                    },
                },
            },
            orderBy: {
                createdAt: "desc",
            },
            skip: (page - 1) * limit,
            take: limit,
        }),
        database_1.default.userSkill.count({ where }),
    ]);
    return {
        skills,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
    };
};
exports.discoverSkillsService = discoverSkillsService;
