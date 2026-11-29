"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPublicProfileService = exports.updateProfileService = void 0;
const database_1 = __importDefault(require("../config/database"));
const updateProfileService = async (userId, profileData) => {
    const updatedUser = await database_1.default.user.update({
        where: { userId },
        data: profileData,
        select: {
            userId: true,
            name: true,
            email: true,
            college: true,
            department: true,
            bio: true,
            profilePicture: true,
            createdAt: true,
        },
    });
    return updatedUser;
};
exports.updateProfileService = updateProfileService;
const getPublicProfileService = async (userId) => {
    const user = await database_1.default.user.findUnique({
        where: { userId },
        select: {
            userId: true,
            name: true,
            college: true,
            department: true,
            bio: true,
            profilePicture: true,
            createdAt: true,
            userSkills: {
                include: {
                    skill: {
                        select: {
                            skillId: true,
                            name: true,
                            category: true,
                            description: true,
                        },
                    },
                },
                orderBy: {
                    createdAt: "desc",
                },
            },
        },
    });
    if (!user) {
        throw new Error("USER_NOT_FOUND");
    }
    return {
        ...user,
        skillsToTeach: user.userSkills.filter((item) => item.skillType === "TEACH"),
        skillsToLearn: user.userSkills.filter((item) => item.skillType === "LEARN"),
        userSkills: undefined,
    };
};
exports.getPublicProfileService = getPublicProfileService;
