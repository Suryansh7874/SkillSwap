
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Starting database seeding...");

  // One common demo password for all five accounts
  const passwordHash = await bcrypt.hash("SkillMesh@123", 10);

  // 1. Create demo students
  const students = [
    {
      name: "Aarav Sharma",
      email: "aarav@demo.com",
      college: "MNNIT Allahabad",
      department: "Computer Science",
      bio: "Full-stack developer interested in building products.",
    },
    {
      name: "Priya Verma",
      email: "priya@demo.com",
      college: "MNNIT Allahabad",
      department: "Electronics",
      bio: "Passionate about UI design and frontend development.",
    },
    {
      name: "Rohan Gupta",
      email: "rohan@demo.com",
      college: "IIT Kanpur",
      department: "Computer Science",
      bio: "Machine learning enthusiast and Python developer.",
    },
    {
      name: "Ananya Singh",
      email: "ananya@demo.com",
      college: "MNNIT Allahabad",
      department: "Mechanical",
      bio: "Interested in communication, design and programming.",
    },
    {
      name: "Kabir Khan",
      email: "kabir@demo.com",
      college: "IIT BHU",
      department: "Electrical",
      bio: "Backend developer exploring AI and cloud computing.",
    },
  ];

  const createdUsers = [];

  for (const student of students) {
    const user = await prisma.user.upsert({
      where: { email: student.email },
      update: {
        name: student.name,
        college: student.college,
        department: student.department,
        bio: student.bio,
      },
      create: {
        ...student,
        passwordHash,
      },
    });

    createdUsers.push(user);
  }

  console.log("5 demo students created/updated.");

  // 2. Create skills
  const skillData = [
    { name: "JavaScript", category: "Programming" },
    { name: "React", category: "Web Development" },
    { name: "Node.js", category: "Web Development" },
    { name: "Python", category: "Programming" },
    { name: "Machine Learning", category: "AI/ML" },
    { name: "UI/UX Design", category: "Design" },
    { name: "C++", category: "Programming" },
    { name: "Public Speaking", category: "Communication" },
  ];

  const skills: Record<string, string> = {};

  for (const item of skillData) {
    const skill = await prisma.skill.upsert({
      where: { name: item.name },
      update: { category: item.category },
      create: item,
    });

    skills[item.name] = skill.skillId;
  }

  console.log("Skills created/updated.");

  // 3. Assign skills to students
  const assignments = [
    // Aarav
    { user: 0, skill: "JavaScript", type: "TEACH", level: "ADVANCED" },
    { user: 0, skill: "Node.js", type: "TEACH", level: "INTERMEDIATE" },
    { user: 0, skill: "React", type: "LEARN", level: "BEGINNER" },

    // Priya
    { user: 1, skill: "React", type: "TEACH", level: "ADVANCED" },
    { user: 1, skill: "UI/UX Design", type: "TEACH", level: "INTERMEDIATE" },
    { user: 1, skill: "Node.js", type: "LEARN", level: "BEGINNER" },

    // Rohan
    { user: 2, skill: "Python", type: "TEACH", level: "ADVANCED" },
    { user: 2, skill: "Machine Learning", type: "TEACH", level: "INTERMEDIATE" },
    { user: 2, skill: "C++", type: "LEARN", level: "INTERMEDIATE" },

    // Ananya
    { user: 3, skill: "Public Speaking", type: "TEACH", level: "ADVANCED" },
    { user: 3, skill: "C++", type: "TEACH", level: "INTERMEDIATE" },
    { user: 3, skill: "UI/UX Design", type: "LEARN", level: "BEGINNER" },

    // Kabir
    { user: 4, skill: "Node.js", type: "TEACH", level: "ADVANCED" },
    { user: 4, skill: "Machine Learning", type: "LEARN", level: "BEGINNER" },
    { user: 4, skill: "Python", type: "LEARN", level: "INTERMEDIATE" },
  ];

  for (const item of assignments) {
    await prisma.userSkill.upsert({
      where: {
        userId_skillId_skillType: {
          userId: createdUsers[item.user].userId,
          skillId: skills[item.skill],
          skillType: item.type as "TEACH" | "LEARN",
        },
      },
      update: {
        proficiency: item.level as
          | "BEGINNER"
          | "INTERMEDIATE"
          | "ADVANCED",
      },
      create: {
        userId: createdUsers[item.user].userId,
        skillId: skills[item.skill],
        skillType: item.type as "TEACH" | "LEARN",
        proficiency: item.level as
          | "BEGINNER"
          | "INTERMEDIATE"
          | "ADVANCED",
      },
    });
  }

  console.log("Student skills assigned.");
  console.log("Database seeding completed successfully!");
}

main()
  .catch((error) => {
    console.error("Seeding failed:", error);
    throw error;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
