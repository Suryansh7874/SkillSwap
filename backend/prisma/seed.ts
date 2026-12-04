
import { PrismaClient } from "@prisma/client";
import { config } from "dotenv";
config(); // Load environment variables from .env file
import bcrypt from "bcryptjs";
import "dotenv/config";
const prisma = new PrismaClient();

const daysAgo = (days: number) =>
  new Date(Date.now() - days * 24 * 60 * 60 * 1000);

const daysFromNow = (days: number) =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000);

async function main() {
  console.log("Starting SkillMesh database seeding...");

  const passwordHash = await bcrypt.hash("SkillMesh@123", 10);

  // =====================================================
  // 1. USERS
  // =====================================================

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

  const users: Array<{ userId: string }> = [];

  for (const student of students) {
    const user = await prisma.user.upsert({
      where: { email: student.email },

      update: {
        ...student,
        passwordHash,
        accountStatus: "ACTIVE",
        role: "STUDENT",
      },

      create: {
        ...student,
        passwordHash,
        accountStatus: "ACTIVE",
        role: "STUDENT",
      },
    });

    users.push(user);
  }

  const [aarav, priya, rohan, ananya, kabir] = users;

  console.log("Users seeded.");

  // =====================================================
  // 2. SKILLS
  // =====================================================

  const skillData = [
    { name: "JavaScript", category: "Programming", description: "Modern JavaScript development." },
    { name: "React", category: "Web Development", description: "Frontend development using React." },
    { name: "Node.js", category: "Web Development", description: "Backend development using Node.js." },
    { name: "Python", category: "Programming", description: "Python programming and automation." },
    { name: "Machine Learning", category: "AI/ML", description: "Machine learning algorithms and applications." },
    { name: "UI/UX Design", category: "Design", description: "User interface and experience design." },
    { name: "C++", category: "Programming", description: "C++ programming and problem solving." },
    { name: "Public Speaking", category: "Communication", description: "Communication and presentation skills." },
  ];

  const skills: Record<string, string> = {};

  for (const item of skillData) {
    const skill = await prisma.skill.upsert({
      where: { name: item.name },
      update: item,
      create: item,
    });

    skills[item.name] = skill.skillId;
  }

  console.log("Skills seeded.");

  // =====================================================
  // 3. USER SKILLS
  // =====================================================

  const skillAssignments = [
    { user: aarav, skill: "JavaScript", type: "TEACH", level: "ADVANCED" },
    { user: aarav, skill: "Node.js", type: "TEACH", level: "INTERMEDIATE" },
    { user: aarav, skill: "React", type: "LEARN", level: "BEGINNER" },

    { user: priya, skill: "React", type: "TEACH", level: "ADVANCED" },
    { user: priya, skill: "UI/UX Design", type: "TEACH", level: "INTERMEDIATE" },
    { user: priya, skill: "Node.js", type: "LEARN", level: "BEGINNER" },

    { user: rohan, skill: "Python", type: "TEACH", level: "ADVANCED" },
    { user: rohan, skill: "Machine Learning", type: "TEACH", level: "INTERMEDIATE" },
    { user: rohan, skill: "C++", type: "LEARN", level: "INTERMEDIATE" },

    { user: ananya, skill: "Public Speaking", type: "TEACH", level: "ADVANCED" },
    { user: ananya, skill: "C++", type: "TEACH", level: "INTERMEDIATE" },
    { user: ananya, skill: "UI/UX Design", type: "LEARN", level: "BEGINNER" },

    { user: kabir, skill: "Node.js", type: "TEACH", level: "ADVANCED" },
    { user: kabir, skill: "Machine Learning", type: "LEARN", level: "BEGINNER" },
    { user: kabir, skill: "Python", type: "LEARN", level: "INTERMEDIATE" },
  ] as const;

  for (const item of skillAssignments) {
    await prisma.userSkill.upsert({
      where: {
        userId_skillId_skillType: {
          userId: item.user.userId,
          skillId: skills[item.skill],
          skillType: item.type,
        },
      },
      update: {
        proficiency: item.level,
      },
      create: {
        userId: item.user.userId,
        skillId: skills[item.skill],
        skillType: item.type,
        proficiency: item.level,
      },
    });
  }

  console.log("User skills seeded.");

  // =====================================================
  // 4. CONNECTIONS
  // =====================================================

  const connections = [
    {
      connectionId: "demo-connection-1",
      senderId: aarav.userId,
      receiverId: priya.userId,
      status: "ACCEPTED" as const,
    },
    {
      connectionId: "demo-connection-2",
      senderId: rohan.userId,
      receiverId: kabir.userId,
      status: "ACCEPTED" as const,
    },
    {
      connectionId: "demo-connection-3",
      senderId: ananya.userId,
      receiverId: aarav.userId,
      status: "PENDING" as const,
    },
    {
      connectionId: "demo-connection-4",
      senderId: priya.userId,
      receiverId: kabir.userId,
      status: "PENDING" as const,
    },
  ];

  for (const connection of connections) {
    await prisma.connection.upsert({
      where: {
        connectionId: connection.connectionId,
      },
      update: connection,
      create: connection,
    });
  }

  // =====================================================
  // 5. MESSAGES
  // =====================================================

  const messages = [
    {
      messageId: "demo-message-1",
      senderId: aarav.userId,
      receiverId: priya.userId,
      content: "Hey Priya! Would you like to exchange React and Node.js knowledge?",
      createdAt: daysAgo(2),
      readAt: daysAgo(1),
    },
    {
      messageId: "demo-message-2",
      senderId: priya.userId,
      receiverId: aarav.userId,
      content: "Absolutely! I can help you with React components.",
      createdAt: daysAgo(1),
      readAt: daysAgo(1),
    },
    {
      messageId: "demo-message-3",
      senderId: rohan.userId,
      receiverId: kabir.userId,
      content: "Let's discuss how we can build a Python ML project.",
      createdAt: daysAgo(1),
      readAt: null,
    },
  ];

  for (const message of messages) {
    await prisma.message.upsert({
      where: { messageId: message.messageId },
      update: message,
      create: message,
    });
  }

  // =====================================================
  // 6. AVAILABILITY
  // =====================================================

  const availabilityData = [
    { availabilityId: "demo-avail-1", userId: aarav.userId, dayOfWeek: "MONDAY", startTime: "18:00", endTime: "20:00" },
    { availabilityId: "demo-avail-2", userId: aarav.userId, dayOfWeek: "WEDNESDAY", startTime: "17:00", endTime: "19:00" },
    { availabilityId: "demo-avail-3", userId: priya.userId, dayOfWeek: "TUESDAY", startTime: "16:00", endTime: "18:00" },
    { availabilityId: "demo-avail-4", userId: priya.userId, dayOfWeek: "THURSDAY", startTime: "18:00", endTime: "20:00" },
    { availabilityId: "demo-avail-5", userId: rohan.userId, dayOfWeek: "FRIDAY", startTime: "17:00", endTime: "19:00" },
    { availabilityId: "demo-avail-6", userId: kabir.userId, dayOfWeek: "SATURDAY", startTime: "10:00", endTime: "12:00" },
  ];

  for (const item of availabilityData) {
    await prisma.availability.upsert({
      where: { availabilityId: item.availabilityId },
      update: item,
      create: item,
    });
  }

  // =====================================================
  // 7. LEARNING SESSIONS
  // =====================================================

  const sessions = [
    {
      sessionId: "demo-session-1",
      organizerId: priya.userId,
      title: "React Fundamentals Workshop",
      description: "Learn components, props, state and hooks.",
      scheduledAt: daysAgo(5),
      durationMinutes: 90,
      mode: "ONLINE" as const,
      meetingLink: "https://meet.example.com/react-demo",
      status: "COMPLETED" as const,
    },
    {
      sessionId: "demo-session-2",
      organizerId: aarav.userId,
      title: "Node.js Backend Basics",
      description: "Introduction to Express, REST APIs and middleware.",
      scheduledAt: daysFromNow(3),
      durationMinutes: 60,
      mode: "ONLINE" as const,
      meetingLink: "https://meet.example.com/node-demo",
      status: "SCHEDULED" as const,
    },
    {
      sessionId: "demo-session-3",
      organizerId: rohan.userId,
      title: "Introduction to Machine Learning",
      description: "Understand supervised learning and model evaluation.",
      scheduledAt: daysFromNow(5),
      durationMinutes: 120,
      mode: "OFFLINE" as const,
      location: "MNNIT Allahabad, Computer Science Department",
      status: "SCHEDULED" as const,
    },
  ];

  for (const session of sessions) {
    await prisma.learningSession.upsert({
      where: { sessionId: session.sessionId },
      update: session,
      create: session,
    });
  }

  // =====================================================
  // 8. SESSION PARTICIPANTS
  // =====================================================

  const participants = [
    {
      participantId: "demo-participant-1",
      sessionId: "demo-session-1",
      userId: priya.userId,
      role: "HOST" as const,
      status: "ACCEPTED" as const,
      attendanceStatus: "PRESENT" as const,
      joinedAt: daysAgo(5),
    },
    {
      participantId: "demo-participant-2",
      sessionId: "demo-session-1",
      userId: aarav.userId,
      role: "LEARNER" as const,
      status: "ACCEPTED" as const,
      attendanceStatus: "PRESENT" as const,
      joinedAt: daysAgo(5),
    },
    {
      participantId: "demo-participant-3",
      sessionId: "demo-session-2",
      userId: aarav.userId,
      role: "HOST" as const,
      status: "ACCEPTED" as const,
      attendanceStatus: "PENDING" as const,
    },
    {
      participantId: "demo-participant-4",
      sessionId: "demo-session-2",
      userId: priya.userId,
      role: "LEARNER" as const,
      status: "ACCEPTED" as const,
      attendanceStatus: "PENDING" as const,
    },
    {
      participantId: "demo-participant-5",
      sessionId: "demo-session-2",
      userId: kabir.userId,
      role: "LEARNER" as const,
      status: "INVITED" as const,
      attendanceStatus: "PENDING" as const,
    },
    {
      participantId: "demo-participant-6",
      sessionId: "demo-session-3",
      userId: rohan.userId,
      role: "HOST" as const,
      status: "ACCEPTED" as const,
      attendanceStatus: "PENDING" as const,
    },
    {
      participantId: "demo-participant-7",
      sessionId: "demo-session-3",
      userId: kabir.userId,
      role: "LEARNER" as const,
      status: "ACCEPTED" as const,
      attendanceStatus: "PENDING" as const,
    },
  ];

  for (const participant of participants) {
    await prisma.sessionParticipant.upsert({
      where: { participantId: participant.participantId },
      update: participant,
      create: participant,
    });
  }

  // =====================================================
  // 9. REVIEWS
  // =====================================================

  const reviews = [
    {
      reviewId: "demo-review-1",
      sessionId: "demo-session-1",
      reviewerId: aarav.userId,
      revieweeId: priya.userId,
      rating: 5,
      feedback: "Excellent explanation of React fundamentals. Very helpful!",
      createdAt: daysAgo(4),
    },
    {
      reviewId: "demo-review-2",
      sessionId: "demo-session-1",
      reviewerId: priya.userId,
      revieweeId: aarav.userId,
      rating: 5,
      feedback: "Engaged learner who asked thoughtful questions.",
      createdAt: daysAgo(4),
    },
  ];

  for (const review of reviews) {
    await prisma.review.upsert({
      where: {
        sessionId_reviewerId_revieweeId: {
          sessionId: review.sessionId,
          reviewerId: review.reviewerId,
          revieweeId: review.revieweeId,
        },
      },
      update: review,
      create: review,
    });
  }

  // =====================================================
  // 10. LEARNING PROGRESS
  // =====================================================

  const progressData = [
    {
      progressId: "demo-progress-1",
      userId: aarav.userId,
      skillId: skills.React,
      learningGoal: "Build a complete React application.",
      currentLevel: "BEGINNER" as const,
      targetLevel: "ADVANCED" as const,
      progressPercentage: 40,
      targetDate: daysFromNow(45),
      status: "IN_PROGRESS" as const,
    },
    {
      progressId: "demo-progress-2",
      userId: priya.userId,
      skillId: skills["Node.js"],
      learningGoal: "Learn Express and backend API development.",
      currentLevel: "BEGINNER" as const,
      targetLevel: "INTERMEDIATE" as const,
      progressPercentage: 20,
      targetDate: daysFromNow(30),
      status: "IN_PROGRESS" as const,
    },
    {
      progressId: "demo-progress-3",
      userId: kabir.userId,
      skillId: skills["Machine Learning"],
      learningGoal: "Understand basic ML algorithms.",
      currentLevel: "BEGINNER" as const,
      targetLevel: "INTERMEDIATE" as const,
      progressPercentage: 0,
      targetDate: daysFromNow(60),
      status: "NOT_STARTED" as const,
    },
  ];

  for (const progress of progressData) {
    await prisma.learningProgress.upsert({
      where: {
        userId_skillId: {
          userId: progress.userId,
          skillId: progress.skillId,
        },
      },
      update: progress,
      create: progress,
    });
  }

  // =====================================================
  // 11. PROGRESS MILESTONES
  // =====================================================

  const milestones = [
    {
      milestoneId: "demo-milestone-1",
      progressId: "demo-progress-1",
      title: "Learn JSX and components",
      description: "Understand React component structure.",
      status: "COMPLETED" as const,
      completedAt: daysAgo(8),
    },
    {
      milestoneId: "demo-milestone-2",
      progressId: "demo-progress-1",
      title: "Learn props and state",
      description: "Practice passing data and managing state.",
      status: "COMPLETED" as const,
      completedAt: daysAgo(4),
    },
    {
      milestoneId: "demo-milestone-3",
      progressId: "demo-progress-1",
      title: "Learn React hooks",
      description: "Understand useState and useEffect.",
      status: "PENDING" as const,
      completedAt: null,
    },
    {
      milestoneId: "demo-milestone-4",
      progressId: "demo-progress-2",
      title: "Understand Node.js fundamentals",
      description: "Learn modules, npm and asynchronous programming.",
      status: "PENDING" as const,
      completedAt: null,
    },
  ];

  for (const milestone of milestones) {
    await prisma.progressMilestone.upsert({
      where: { milestoneId: milestone.milestoneId },
      update: milestone,
      create: milestone,
    });
  }

  // =====================================================
  // 12. PROGRESS HISTORY
  // =====================================================

  const histories = [
    {
      historyId: "demo-history-1",
      progressId: "demo-progress-1",
      percentage: 10,
      note: "Started learning React.",
      createdAt: daysAgo(10),
    },
    {
      historyId: "demo-history-2",
      progressId: "demo-progress-1",
      percentage: 25,
      note: "Completed JSX and components.",
      createdAt: daysAgo(7),
    },
    {
      historyId: "demo-history-3",
      progressId: "demo-progress-1",
      percentage: 40,
      note: "Completed props and state.",
      createdAt: daysAgo(3),
    },
    {
      historyId: "demo-history-4",
      progressId: "demo-progress-2",
      percentage: 20,
      note: "Started Node.js fundamentals.",
      createdAt: daysAgo(2),
    },
  ];

  for (const history of histories) {
    await prisma.progressHistory.upsert({
      where: { historyId: history.historyId },
      update: history,
      create: history,
    });
  }

  // =====================================================
  // 13. ASSIGNMENTS
  // =====================================================

  const assignments = [
    {
      assignmentId: "demo-assignment-1",
      creatorId: aarav.userId,
      skillId: skills.JavaScript,
      title: "Build a JavaScript Todo App",
      description: "Create a task management application using JavaScript.",
      instructions: "Use DOM manipulation, events and local storage.",
      deadline: daysFromNow(7),
      status: "ACTIVE" as const,
    },
    {
      assignmentId: "demo-assignment-2",
      creatorId: rohan.userId,
      skillId: skills.Python,
      title: "Python Data Analysis",
      description: "Analyze a sample student performance dataset.",
      instructions: "Use Python, Pandas and Matplotlib.",
      deadline: daysFromNow(10),
      status: "ACTIVE" as const,
    },
  ];

  for (const assignment of assignments) {
    await prisma.assignment.upsert({
      where: { assignmentId: assignment.assignmentId },
      update: assignment,
      create: assignment,
    });
  }

  // =====================================================
  // 14. SUBMISSIONS
  // =====================================================

  const submissions = [
    {
      submissionId: "demo-submission-1",
      assignmentId: "demo-assignment-1",
      studentId: priya.userId,
      repositoryUrl: "https://github.com/example/react-todo-demo",
      projectUrl: "https://example.com/todo-demo",
      explanation: "Implemented task creation, deletion and local storage.",
      status: "PENDING" as const,
    },
    {
      submissionId: "demo-submission-2",
      assignmentId: "demo-assignment-2",
      studentId: kabir.userId,
      repositoryUrl: "https://github.com/example/python-analysis-demo",
      explanation: "Analyzed student marks and calculated performance statistics.",
      status: "REVISION_REQUESTED" as const,
      feedback: "Please include visualizations for the analysis.",
      reviewedAt: daysAgo(1),
    },
  ];

  for (const submission of submissions) {
    await prisma.submission.upsert({
      where: {
        assignmentId_studentId: {
          assignmentId: submission.assignmentId,
          studentId: submission.studentId,
        },
      },
      update: submission,
      create: submission,
    });
  }

  // =====================================================
  // 15. SKILL VERIFICATIONS
  // =====================================================

  const admin = await prisma.user.findFirst({
    where: {
      role: "ADMIN",
      accountStatus: "ACTIVE",
    },
    select: {
      userId: true,
    },
  });

  const verifications = [
    {
      verificationId: "demo-verification-1",
      userId: aarav.userId,
      skillId: skills.JavaScript,
      reviewerId: null,
      evidenceType: "GITHUB_PROJECT" as const,
      evidenceUrl: "https://github.com/example/javascript-project",
      description: "Built a JavaScript project demonstrating advanced concepts.",
      status: "PENDING" as const,
      reviewerNote: null,
      reviewedAt: null,
    },
    {
      verificationId: "demo-verification-2",
      userId: priya.userId,
      skillId: skills.React,
      reviewerId: admin?.userId ?? null,
      evidenceType: "LIVE_DEMO" as const,
      evidenceUrl: "https://example.com/react-portfolio",
      description: "Demonstrated React components and state management.",
      status: admin ? "APPROVED" as const : "PENDING" as const,
      reviewerNote: admin ? "Good practical demonstration." : null,
      reviewedAt: admin ? daysAgo(2) : null,
    },
    {
      verificationId: "demo-verification-3",
      userId: rohan.userId,
      skillId: skills.Python,
      reviewerId: null,
      evidenceType: "CERTIFICATE" as const,
      evidenceUrl: "https://example.com/python-certificate",
      description: "Completed a Python programming course.",
      status: "PENDING" as const,
      reviewerNote: null,
      reviewedAt: null,
    },
  ];

  for (const verification of verifications) {
    await prisma.skillVerification.upsert({
      where: { verificationId: verification.verificationId },
      update: verification,
      create: verification,
    });
  }

  // =====================================================
  // 16. SKILL ENDORSEMENTS
  // =====================================================

  const endorsements = [
    {
      endorsementId: "demo-endorsement-1",
      giverId: priya.userId,
      receiverId: aarav.userId,
      skillId: skills.JavaScript,
      message: "Aarav has excellent JavaScript problem-solving skills.",
    },
    {
      endorsementId: "demo-endorsement-2",
      giverId: aarav.userId,
      receiverId: priya.userId,
      skillId: skills.React,
      message: "Priya explains React concepts very clearly.",
    },
    {
      endorsementId: "demo-endorsement-3",
      giverId: kabir.userId,
      receiverId: rohan.userId,
      skillId: skills.Python,
      message: "Rohan has strong Python and ML fundamentals.",
    },
  ];

  for (const endorsement of endorsements) {
    await prisma.skillEndorsement.upsert({
      where: {
        giverId_receiverId_skillId: {
          giverId: endorsement.giverId,
          receiverId: endorsement.receiverId,
          skillId: endorsement.skillId,
        },
      },
      update: endorsement,
      create: endorsement,
    });
  }

  // =====================================================
  // 17. LEARNING GROUPS
  // =====================================================

  const groups = [
    {
      groupId: "demo-group-1",
      creatorId: aarav.userId,
      name: "Full Stack Developers",
      description: "A community for students learning frontend and backend development.",
      category: "Web Development",
      status: "ACTIVE" as const,
    },
    {
      groupId: "demo-group-2",
      creatorId: rohan.userId,
      name: "AI and Machine Learning Circle",
      description: "Discuss ML algorithms, Python projects and AI applications.",
      category: "AI/ML",
      status: "ACTIVE" as const,
    },
  ];

  for (const group of groups) {
    await prisma.learningGroup.upsert({
      where: { groupId: group.groupId },
      update: group,
      create: group,
    });
  }

  // =====================================================
  // 18. GROUP MEMBERS
  // =====================================================

  const groupMembers = [
    {
      membershipId: "demo-membership-1",
      groupId: "demo-group-1",
      userId: aarav.userId,
      role: "ADMIN" as const,
      status: "ACCEPTED" as const,
      joinedAt: daysAgo(10),
    },
    {
      membershipId: "demo-membership-2",
      groupId: "demo-group-1",
      userId: priya.userId,
      role: "MEMBER" as const,
      status: "ACCEPTED" as const,
      joinedAt: daysAgo(8),
    },
    {
      membershipId: "demo-membership-3",
      groupId: "demo-group-1",
      userId: kabir.userId,
      role: "MEMBER" as const,
      status: "PENDING" as const,
      joinedAt: null,
    },
    {
      membershipId: "demo-membership-4",
      groupId: "demo-group-2",
      userId: rohan.userId,
      role: "ADMIN" as const,
      status: "ACCEPTED" as const,
      joinedAt: daysAgo(7),
    },
    {
      membershipId: "demo-membership-5",
      groupId: "demo-group-2",
      userId: kabir.userId,
      role: "MEMBER" as const,
      status: "ACCEPTED" as const,
      joinedAt: daysAgo(5),
    },
  ];

  for (const member of groupMembers) {
    await prisma.groupMember.upsert({
      where: { membershipId: member.membershipId },
      update: member,
      create: member,
    });
  }

  // =====================================================
  // 19. NOTIFICATIONS
  // =====================================================

  const notifications = [
    {
      notificationId: "demo-notification-1",
      userId: priya.userId,
      actorId: aarav.userId,
      type: "CONNECTION_ACCEPTED" as const,
      title: "Connection accepted",
      message: "You are now connected with Aarav Sharma.",
      resourceType: "CONNECTION",
      resourceId: "demo-connection-1",
      isRead: true,
      createdAt: daysAgo(3),
    },
    {
      notificationId: "demo-notification-2",
      userId: aarav.userId,
      actorId: ananya.userId,
      type: "CONNECTION_REQUEST" as const,
      title: "New connection request",
      message: "Ananya Singh wants to connect with you.",
      resourceType: "CONNECTION",
      resourceId: "demo-connection-3",
      isRead: false,
      createdAt: daysAgo(1),
    },
    {
      notificationId: "demo-notification-3",
      userId: aarav.userId,
      actorId: priya.userId,
      type: "VERIFICATION_REVIEWED" as const,
      title: "Skill verification update",
      message: "Your JavaScript skill verification is awaiting review.",
      resourceType: "VERIFICATION",
      resourceId: "demo-verification-1",
      isRead: false,
      createdAt: daysAgo(1),
    },
    {
      notificationId: "demo-notification-4",
      userId: priya.userId,
      actorId: aarav.userId,
      type: "NEW_MESSAGE" as const,
      title: "New message",
      message: "Aarav Sharma sent you a message.",
      resourceType: "MESSAGE",
      resourceId: "demo-message-1",
      isRead: false,
      createdAt: daysAgo(2),
    },
    {
      notificationId: "demo-notification-5",
      userId: kabir.userId,
      actorId: rohan.userId,
      type: "SESSION_INVITATION" as const,
      title: "Learning session invitation",
      message: "Rohan invited you to Introduction to Machine Learning.",
      resourceType: "SESSION",
      resourceId: "demo-session-3",
      isRead: false,
      createdAt: daysAgo(1),
    },
    {
      notificationId: "demo-notification-6",
      userId: kabir.userId,
      actorId: rohan.userId,
      type: "ASSIGNMENT_CREATED" as const,
      title: "New assignment",
      message: "A Python Data Analysis assignment is available.",
      resourceType: "ASSIGNMENT",
      resourceId: "demo-assignment-2",
      isRead: true,
      createdAt: daysAgo(2),
    },
  ];

  for (const notification of notifications) {
    await prisma.notification.upsert({
      where: { notificationId: notification.notificationId },
      update: notification,
      create: notification,
    });
  }

  console.log("----------------------------------");
  console.log("SkillMesh database seeding completed!");
  console.log("Demo accounts: 5");
  console.log("Demo password: SkillMesh@123");
  console.log("Admin account changed: No");
  console.log("----------------------------------");
}

main()
  .catch((error) => {
    console.error("Seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
