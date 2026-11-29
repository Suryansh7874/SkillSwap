"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.discoverUsersService = void 0;
const database_1 = __importDefault(require("../config/database"));
const discoverUsersService = async (currentUserId, filters) => {
    const { search, college, department, skill, skillType, proficiency, page, limit, } = filters;
    const where = {
        userId: { not: currentUserId },
        accountStatus: "ACTIVE",
        ...(search && {
            name: {
                contains: search,
                mode: "insensitive",
            },
        }),
        ...(college && {
            college: {
                contains: college,
                mode: "insensitive",
            },
        }),
        ...(department && {
            department: {
                contains: department,
                mode: "insensitive",
            },
        }),
        ...((skill || skillType || proficiency) && {
            userSkills: {
                some: {
                    ...(skillType && { skillType }),
                    ...(proficiency && { proficiency }),
                    ...(skill && {
                        skill: {
                            is: {
                                name: {
                                    contains: skill,
                                    mode: "insensitive",
                                },
                            },
                        },
                    }),
                },
            },
        }),
    };
    const [users, total] = await Promise.all([
        database_1.default.user.findMany({
            where,
            select: {
                userId: true,
                name: true,
                college: true,
                department: true,
                bio: true,
                profilePicture: true,
                userSkills: {
                    select: {
                        skillType: true,
                        proficiency: true,
                        skill: {
                            select: {
                                name: true,
                                category: true,
                            },
                        },
                    },
                },
            },
            orderBy: {
                createdAt: "desc",
            },
            skip: (page - 1) * limit,
            take: limit,
        }),
        database_1.default.user.count({ where }),
    ]);
    const formattedUsers = users.map((user) => ({
        userId: user.userId,
        name: user.name,
        college: user.college,
        department: user.department,
        bio: user.bio,
        profilePicture: user.profilePicture,
        skillsToTeach: user.userSkills
            .filter((item) => item.skillType === "TEACH")
            .map((item) => ({
            name: item.skill.name,
            proficiency: item.proficiency,
        })),
        skillsToLearn: user.userSkills
            .filter((item) => item.skillType === "LEARN")
            .map((item) => ({
            name: item.skill.name,
            proficiency: item.proficiency,
        })),
    }));
    return {
        users: formattedUsers,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
};
exports.discoverUsersService = discoverUsersService;
