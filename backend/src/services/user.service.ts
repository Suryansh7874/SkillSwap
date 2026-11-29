import prisma from "../config/database";
import { Prisma } from "@prisma/client";

interface DiscoverUsersFilters {
  search?: string;
  college?: string;
  department?: string;
  skill?: string;
  skillType?: "TEACH" | "LEARN";
  proficiency?: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  page: number;
  limit: number;
}

export const discoverUsersService = async (
  currentUserId: string,
  filters: DiscoverUsersFilters
) => {
  const {
    search,
    college,
    department,
    skill,
    skillType,
    proficiency,
    page,
    limit,
  } = filters;

  const where: Prisma.UserWhereInput = {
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
    prisma.user.findMany({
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

    prisma.user.count({ where }),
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