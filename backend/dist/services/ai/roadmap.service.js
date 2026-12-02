"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateLearningRoadmapService = generateLearningRoadmapService;
exports.saveGeneratedRoadmapService = saveGeneratedRoadmapService;
exports.toggleRoadmapMilestoneService = toggleRoadmapMilestoneService;
const database_1 = __importDefault(require("../../config/database"));
const aiProvider_1 = require("./aiProvider");
const DOMAIN_BLUEPRINTS = {
    react: {
        phases: [
            {
                title: "Core Components & Mental Model",
                focus: "JSX, component composition, props, and state basics",
                peerSwapTip: "Pair with a React mentor for a 45-min live component breakdown.",
                milestones: [
                    {
                        title: "Master JSX, functional components & props",
                        description: "Build reusable presentational components with clean prop interfaces and conditional rendering.",
                        deliverable: "Interactive Profile & Skill Card UI",
                        sessionTopic: "Component Architecture & Props Patterns",
                    },
                    {
                        title: "Manage local state & events with useState",
                        description: "Handle controlled forms, list mutations, and lifted state across sibling components.",
                        deliverable: "Filterable Task Tracker",
                        sessionTopic: "State Lifting & Controlled Inputs Review",
                    },
                ],
            },
            {
                title: "Hooks, Effects & API Integration",
                focus: "useEffect lifecycle, custom hooks, routing, and async data",
                peerSwapTip: "Schedule a code-review session to inspect effect dependencies and loading states.",
                milestones: [
                    {
                        title: "Handle side effects & REST APIs cleanly",
                        description: "Fetch data with cancellation guards, loading skeletons, and resilient error handling.",
                        deliverable: "Live API Explorer with Search & Pagination",
                        sessionTopic: "Async Effects & Race-Condition Prevention",
                    },
                    {
                        title: "Extract reusable custom hooks & client routing",
                        description: "Organize shared logic into custom hooks and structure multi-page navigation.",
                        deliverable: "Multi-view Dashboard Prototype",
                        sessionTopic: "Custom Hooks & Context Design",
                    },
                ],
            },
            {
                title: "Architecture, Performance & Production Polish",
                focus: "Memoization, accessibility, testing, and capstone delivery",
                peerSwapTip: "Swap a mock demo review session in exchange for teaching one of your core skills.",
                milestones: [
                    {
                        title: "Optimize rendering & accessibility",
                        description: "Apply semantic landmarks, keyboard navigation, and profiling to eliminate unnecessary re-renders.",
                        deliverable: "Lighthouse & Accessibility Audit Fixes",
                        sessionTopic: "React Performance Profiling & A11y",
                    },
                    {
                        title: "Ship an end-to-end capstone project",
                        description: "Combine authentication, state management, and responsive UI into a portfolio-ready app.",
                        deliverable: "Deployed Capstone App + Verification Demo",
                        sessionTopic: "Capstone Architecture Critique",
                    },
                ],
            },
        ],
    },
    javascript: {
        phases: [
            {
                title: "Language Foundations & Modern ES6+",
                focus: "Scope, closures, destructuring, array methods, and modules",
                peerSwapTip: "Run a 30-min flash quiz & live debugging swap with a peer.",
                milestones: [
                    {
                        title: "Master closures, scope & functional array methods",
                        description: "Transform and aggregate data fluently with map, filter, reduce, and lexical closures.",
                        deliverable: "Data Transformation Utility Suite",
                        sessionTopic: "Closures & Functional Patterns",
                    },
                    {
                        title: "Understand prototypes, this-binding & ES modules",
                        description: "Structure multi-file code cleanly with ESM imports/exports and predictable execution context.",
                        deliverable: "Modular CLI or Browser Utility",
                        sessionTopic: "Execution Context & Module Design",
                    },
                ],
            },
            {
                title: "Asynchronous JavaScript & Browser APIs",
                focus: "Event loop, Promises, async/await, and DOM events",
                peerSwapTip: "Do a pair-programming session tracing async execution order.",
                milestones: [
                    {
                        title: "Conquer the Event Loop, Promises & async/await",
                        description: "Compose concurrent requests with Promise.allSettled, timeouts, and structured error handling.",
                        deliverable: "Resilient API Fetcher with Retries",
                        sessionTopic: "Event Loop & Async Concurrency",
                    },
                    {
                        title: "Build interactive DOM & Storage workflows",
                        description: "Use event delegation, debouncing, and localStorage/sessionStorage cleanly.",
                        deliverable: "Interactive Notes & Search Widget",
                        sessionTopic: "DOM Performance & Debouncing",
                    },
                ],
            },
            {
                title: "Clean Code, Testing & Real-World Patterns",
                focus: "Unit tests, error boundaries, and production debugging",
                peerSwapTip: "Teach a beginner a JS concept—teaching cements mastery.",
                milestones: [
                    {
                        title: "Write unit tests & edge-case guards",
                        description: "Cover pure logic and async failure paths with automated assertions.",
                        deliverable: "Tested JavaScript Mini-Library",
                        sessionTopic: "Test-Driven JavaScript Workshop",
                    },
                ],
            },
        ],
    },
    "node.js": {
        phases: [
            {
                title: "Runtime, Express & REST API Design",
                focus: "HTTP fundamentals, middleware, routing, and validation",
                peerSwapTip: "Walk through your API endpoints with a peer to check status codes and edge cases.",
                milestones: [
                    {
                        title: "Build structured Express routers & middleware",
                        description: "Separate routes, controllers, services, and Zod input validation cleanly.",
                        deliverable: "Validated CRUD REST Service",
                        sessionTopic: "Clean Express Layered Architecture",
                    },
                    {
                        title: "Implement JWT auth & role-based access control",
                        description: "Hash passwords safely, verify tokens, and protect sensitive routes.",
                        deliverable: "Auth & Protected Resource Middleware",
                        sessionTopic: "JWT Security & Auth Flows",
                    },
                ],
            },
            {
                title: "Databases, Real-Time & Production Readiness",
                focus: "Prisma/SQL modeling, transactions, WebSockets, and error handling",
                peerSwapTip: "Co-design a schema and review N+1 query avoidance in a swap session.",
                milestones: [
                    {
                        title: "Model relational schemas & atomic transactions",
                        description: "Design indexed Prisma/SQL models and wrap multi-step writes in transactions.",
                        deliverable: "Relational Backend Module with Migrations",
                        sessionTopic: "Schema Design & Query Optimization",
                    },
                    {
                        title: "Add real-time events, logging & deployment checks",
                        description: "Integrate Socket.IO rooms, centralized error handling, and health endpoints.",
                        deliverable: "Production-Ready API Service",
                        sessionTopic: "Real-Time Sockets & Error Handling",
                    },
                ],
            },
        ],
    },
    python: {
        phases: [
            {
                title: "Pythonic Foundations & Data Structures",
                focus: "Comprehensions, functions, OOP, virtual environments, and typing",
                peerSwapTip: "Compare your solution with a peer's Pythonic refactor.",
                milestones: [
                    {
                        title: "Write idiomatic Python with comprehensions & type hints",
                        description: "Use lists, dicts, sets, dataclasses, and typing annotations effectively.",
                        deliverable: "Typed CLI Data Parser",
                        sessionTopic: "Pythonic Idioms & Type Annotations",
                    },
                    {
                        title: "Structure packages, file I/O & error handling",
                        description: "Organize modules with context managers, custom exceptions, and clean virtualenvs.",
                        deliverable: "Automated File & Report Processor",
                        sessionTopic: "Modules, Context Managers & Exceptions",
                    },
                ],
            },
            {
                title: "Applied Libraries, APIs & Testing",
                focus: "Pandas/Requests or FastAPI, pytest, and real automation",
                peerSwapTip: "Schedule a debugging or code-review session on a real dataset or API.",
                milestones: [
                    {
                        title: "Build an API/data pipeline with automated pytest coverage",
                        description: "Integrate external JSON/CSV sources, validate outputs, and test edge cases with pytest.",
                        deliverable: "Tested Python Automation or API Project",
                        sessionTopic: "Pytest Fixtures & Applied Python",
                    },
                ],
            },
        ],
    },
    "machine learning": {
        phases: [
            {
                title: "Data Prep & Supervised Learning Core",
                focus: "Train/test splits, feature engineering, linear/tree models",
                peerSwapTip: "Review a Kaggle or student dataset notebook together with an ML mentor.",
                milestones: [
                    {
                        title: "Explore datasets, clean features & prevent data leakage",
                        description: "Handle missing values, encoding, scaling, and reproducible train/validation/test splits.",
                        deliverable: "Exploratory Data & Feature Pipeline",
                        sessionTopic: "Data Cleaning & Leakage Pitfalls",
                    },
                    {
                        title: "Train & compare baseline regression/classification models",
                        description: "Evaluate linear models, random forests, and gradient boosting with appropriate metrics.",
                        deliverable: "Model Benchmark Notebook",
                        sessionTopic: "Bias-Variance Tradeoff & Metrics",
                    },
                ],
            },
            {
                title: "Tuning, Neural Nets & Deployment",
                focus: "Cross-validation, error analysis, and serving predictions",
                peerSwapTip: "Present your model's error analysis in a 45-min peer critique session.",
                milestones: [
                    {
                        title: "Perform error analysis & hyperparameter tuning",
                        description: "Inspect confusion matrices, SHAP/feature importances, and cross-validated tuning.",
                        deliverable: "Tuned Model + Error Analysis Report",
                        sessionTopic: "Feature Importance & Cross-Validation",
                    },
                    {
                        title: "Wrap model into an interactive inference endpoint",
                        description: "Serve predictions cleanly via an API or lightweight UI demo.",
                        deliverable: "Live ML Prediction Demo",
                        sessionTopic: "Model Serving & Evaluation in Production",
                    },
                ],
            },
        ],
    },
    "ui/ux design": {
        phases: [
            {
                title: "Visual Hierarchy & User Flows",
                focus: "Typography, spacing systems, wireframing, and user journeys",
                peerSwapTip: "Swap a 30-min design critique with a developer or fellow designer.",
                milestones: [
                    {
                        title: "Map user flows & low-fidelity wireframes",
                        description: "Define user goals, edge states, and clear information architecture before styling.",
                        deliverable: "End-to-End User Flow & Wireframe Set",
                        sessionTopic: "Information Architecture & Wireframing",
                    },
                    {
                        title: "Design a consistent type, color & spacing system",
                        description: "Establish accessible contrast ratios, modular scales, and reusable Figma components.",
                        deliverable: "Mini Design System & Component Kit",
                        sessionTopic: "Design Tokens & Accessibility Contrast",
                    },
                ],
            },
            {
                title: "Interactive Prototyping & Usability Feedback",
                focus: "Micro-interactions, responsive layouts, and usability testing",
                peerSwapTip: "Run a live 5-task usability test with a SkillSwap peer.",
                milestones: [
                    {
                        title: "Build clickable prototypes & run peer usability tests",
                        description: "Observe real users navigating your prototype and iterate on friction points.",
                        deliverable: "Tested High-Fidelity Prototype + Iteration Log",
                        sessionTopic: "Usability Testing & Critique",
                    },
                ],
            },
        ],
    },
};
function buildAdaptiveRoadmapFallback(input, knownSkills) {
    const key = (0, aiProvider_1.findSkillGraphKey)(input.skillName);
    const blueprint = key ? DOMAIN_BLUEPRINTS[key] : null;
    const totalWeeks = Math.max(2, Math.min(16, input.targetWeeks ?? 6));
    const weeklyHours = Math.max(2, Math.min(30, input.weeklyHours ?? 5));
    if (blueprint) {
        const numPhases = blueprint.phases.length;
        const baseWeeks = Math.max(1, Math.floor(totalWeeks / numPhases));
        let remainder = totalWeeks - baseWeeks * numPhases;
        const phases = blueprint.phases.map((phase, idx) => {
            const durationWeeks = baseWeeks + (remainder > 0 ? 1 : 0);
            if (remainder > 0)
                remainder--;
            const phaseHours = durationWeeks * weeklyHours;
            const perMilestoneHours = Math.max(2, Math.round(phaseHours / phase.milestones.length));
            return {
                phaseNumber: idx + 1,
                title: phase.title,
                durationWeeks,
                focus: phase.focus,
                peerSwapTip: phase.peerSwapTip,
                milestones: phase.milestones.map((m) => ({
                    title: m.title,
                    description: m.description,
                    estimatedHours: perMilestoneHours,
                    deliverable: m.deliverable,
                    sessionTopic: m.sessionTopic,
                })),
            };
        });
        const prereqNote = knownSkills.length > 0
            ? ` Tailored around your existing background in ${knownSkills
                .slice(0, 3)
                .join(", ")}.`
            : "";
        return {
            summary: `A ${totalWeeks}-week (${weeklyHours} hrs/week) structured path to take your ${input.skillName} skills from ${input.currentLevel.toLowerCase()} to ${input.targetLevel.toLowerCase()}.${prereqNote}`,
            phases,
        };
    }
    // Dynamic blueprint for any custom skill
    const weeksPerPhase = Math.max(1, Math.round(totalWeeks / 3));
    const hoursPerMilestone = Math.max(2, Math.round((weeksPerPhase * weeklyHours) / 2));
    return {
        summary: `A tailored ${totalWeeks}-week roadmap (${weeklyHours} hrs/week) to advance ${input.skillName} from ${input.currentLevel.toLowerCase()} to ${input.targetLevel.toLowerCase()}${input.goal ? ` with focus on "${input.goal}"` : ""}.`,
        phases: [
            {
                phaseNumber: 1,
                title: `${input.skillName} Core Mental Model & Foundations`,
                durationWeeks: weeksPerPhase,
                focus: `Key vocabulary, core principles, and foundational workflows in ${input.skillName}`,
                peerSwapTip: `Book a 45-min kickoff session with a ${input.skillName} peer mentor to validate your setup and study plan.`,
                milestones: [
                    {
                        title: `Map core concepts & toolkit for ${input.skillName}`,
                        description: `Set up your working environment and practice the fundamental building blocks of ${input.skillName}.`,
                        estimatedHours: hoursPerMilestone,
                        deliverable: `Starter ${input.skillName} Reference Notes & Sandbox`,
                        sessionTopic: `${input.skillName} Foundations & Best Practices`,
                    },
                    {
                        title: `Complete 2 guided mini-exercises in ${input.skillName}`,
                        description: `Reinforce core techniques through deliberate, small-scope exercises.`,
                        estimatedHours: hoursPerMilestone,
                        deliverable: `Two Annotated Practice Exercises`,
                        sessionTopic: `Guided Exercise Walkthrough & Debugging`,
                    },
                ],
            },
            {
                phaseNumber: 2,
                title: `Applied Practice & Problem Solving`,
                durationWeeks: weeksPerPhase,
                focus: `Realistic scenarios, common pitfalls, and intermediate patterns in ${input.skillName}`,
                peerSwapTip: `Exchange a skill-swap session: have a peer critique your mid-point project.`,
                milestones: [
                    {
                        title: `Build an intermediate real-world project`,
                        description: `Apply ${input.skillName} end-to-end on a realistic problem${input.goal ? ` aligned with "${input.goal}"` : ""}.`,
                        estimatedHours: hoursPerMilestone * 2,
                        deliverable: `Working ${input.skillName} Mini-Project`,
                        sessionTopic: `Mid-Project Architecture & Feedback`,
                    },
                ],
            },
            {
                phaseNumber: 3,
                title: `Mastery, Review & Capstone Showcase`,
                durationWeeks: Math.max(1, totalWeeks - weeksPerPhase * 2),
                focus: `Refinement, edge cases, peer teaching, and verification readiness`,
                peerSwapTip: `Teach a beginner the fundamentals of ${input.skillName} in a swap session to solidify mastery.`,
                milestones: [
                    {
                        title: `Polish capstone & run a peer review demo`,
                        description: `Refine edge cases, document decisions, and present your work for peer endorsement.`,
                        estimatedHours: hoursPerMilestone * 2,
                        deliverable: `Portfolio Capstone + Peer Feedback`,
                        sessionTopic: `Capstone Demo & Skill Verification Prep`,
                    },
                ],
            },
        ],
    };
}
async function generateLearningRoadmapService(userId, input) {
    const user = await database_1.default.user.findUnique({
        where: { userId },
        include: {
            userSkills: { include: { skill: true } },
        },
    });
    if (!user) {
        throw new Error("User not found");
    }
    const trimmedName = input.skillName.trim();
    const weeklyHours = input.weeklyHours ?? 5;
    const targetWeeks = input.targetWeeks ?? 6;
    const goal = input.goal?.trim() ||
        `Reach ${input.targetLevel.toLowerCase()} proficiency in ${trimmedName}`;
    const knownSkills = user.userSkills
        .filter((us) => us.skillType === "TEACH")
        .map((us) => us.skill.name);
    const graphKey = (0, aiProvider_1.findSkillGraphKey)(trimmedName);
    const prerequisites = graphKey ? aiProvider_1.SKILL_GRAPH[graphKey].prerequisites : [];
    const missingPrereqs = prerequisites.filter((req) => !user.userSkills.some((us) => (0, aiProvider_1.normalizeSkillName)(us.skill.name) === (0, aiProvider_1.normalizeSkillName)(req)));
    // Find matching catalog skill & community mentors
    const [matchedSkill, mentorsRaw] = await Promise.all([
        database_1.default.skill.findFirst({
            where: { name: { equals: trimmedName, mode: "insensitive" } },
        }),
        database_1.default.userSkill.findMany({
            where: {
                skillType: "TEACH",
                userId: { not: userId },
                user: { accountStatus: "ACTIVE" },
                skill: {
                    name: { contains: trimmedName, mode: "insensitive" },
                },
            },
            include: {
                skill: true,
                user: {
                    select: {
                        userId: true,
                        name: true,
                        college: true,
                        department: true,
                        profilePicture: true,
                        verificationRequests: {
                            where: { status: "APPROVED" },
                            select: { skillId: true },
                        },
                    },
                },
            },
            take: 4,
        }),
    ]);
    const fallback = () => buildAdaptiveRoadmapFallback(input, knownSkills);
    const aiResult = await (0, aiProvider_1.generateStructuredJSON)(JSON.stringify({
        skillName: trimmedName,
        currentLevel: input.currentLevel,
        targetLevel: input.targetLevel,
        goal,
        weeklyHours,
        targetWeeks,
        learnerExistingSkills: knownSkills,
        missingPrerequisites: missingPrereqs,
    }), `You are SkillSwap AI Curriculum Architect. Create a practical, milestone-based peer-learning roadmap.
Return strictly valid JSON matching:
{
  "summary": "string (1-2 sentences)",
  "phases": [
    {
      "phaseNumber": 1,
      "title": "string",
      "durationWeeks": number,
      "focus": "string",
      "peerSwapTip": "string (how to leverage a 1-on-1 peer session here)",
      "milestones": [
        {
          "title": "string (concise, max 80 chars)",
          "description": "string (1-2 sentences)",
          "estimatedHours": number,
          "deliverable": "string",
          "sessionTopic": "string"
        }
      ]
    }
  ]
}
Generate 3 phases and 2 milestones per phase.`, fallback);
    const phases = Array.isArray(aiResult.data?.phases)
        ? aiResult.data.phases
        : fallback().phases;
    const totalHours = phases.reduce((sum, phase) => sum +
        phase.milestones.reduce((mSum, m) => mSum + (Number(m.estimatedHours) || 3), 0), 0);
    const estimatedWeeks = phases.reduce((sum, phase) => sum + (Number(phase.durationWeeks) || 2), 0);
    return {
        source: aiResult.source,
        skillId: matchedSkill?.skillId ?? null,
        skillName: matchedSkill?.name ?? trimmedName,
        currentLevel: input.currentLevel,
        targetLevel: input.targetLevel,
        goal,
        weeklyHours,
        estimatedWeeks,
        totalHours,
        summary: aiResult.data?.summary || fallback().summary,
        missingPrerequisites: missingPrereqs,
        tailoredFromSkills: knownSkills.slice(0, 4),
        phases,
        matchingMentors: mentorsRaw.map((m) => ({
            userId: m.user.userId,
            name: m.user.name,
            college: m.user.college,
            department: m.user.department,
            profilePicture: m.user.profilePicture,
            proficiency: m.proficiency,
            skillName: m.skill.name,
            verified: m.user.verificationRequests.some((v) => v.skillId === m.skillId),
        })),
    };
}
async function saveGeneratedRoadmapService(userId, input) {
    const existingSkill = await database_1.default.skill.findFirst({
        where: {
            name: { equals: input.skillName.trim(), mode: "insensitive" },
        },
    });
    const skill = existingSkill ??
        (await database_1.default.skill.create({
            data: {
                name: input.skillName.trim(),
                category: input.category?.trim() || "General",
            },
        }));
    const targetDate = input.estimatedWeeks
        ? new Date(Date.now() + input.estimatedWeeks * 7 * 24 * 60 * 60 * 1000)
        : null;
    return database_1.default.$transaction(async (tx) => {
        const existingProgress = await tx.learningProgress.findUnique({
            where: {
                userId_skillId: {
                    userId,
                    skillId: skill.skillId,
                },
            },
            include: { milestones: true },
        });
        if (existingProgress) {
            await tx.progressMilestone.deleteMany({
                where: { progressId: existingProgress.progressId },
            });
            const updated = await tx.learningProgress.update({
                where: { progressId: existingProgress.progressId },
                data: {
                    learningGoal: input.learningGoal,
                    currentLevel: input.currentLevel,
                    targetLevel: input.targetLevel,
                    targetDate,
                    progressPercentage: 0,
                    status: "NOT_STARTED",
                    milestones: {
                        create: input.milestones.map((m) => ({
                            title: m.title.slice(0, 150),
                            description: m.description?.slice(0, 500),
                        })),
                    },
                    history: {
                        create: {
                            percentage: 0,
                            note: "Regenerated AI learning roadmap",
                        },
                    },
                },
                include: {
                    skill: true,
                    milestones: { orderBy: { createdAt: "asc" } },
                },
            });
            return updated;
        }
        // Also ensure user has this skill in LEARN list if not already present
        const existingUserSkill = await tx.userSkill.findUnique({
            where: {
                userId_skillId_skillType: {
                    userId,
                    skillId: skill.skillId,
                    skillType: "LEARN",
                },
            },
        });
        if (!existingUserSkill) {
            await tx.userSkill.create({
                data: {
                    userId,
                    skillId: skill.skillId,
                    skillType: "LEARN",
                    proficiency: input.currentLevel,
                },
            });
        }
        return tx.learningProgress.create({
            data: {
                userId,
                skillId: skill.skillId,
                learningGoal: input.learningGoal,
                currentLevel: input.currentLevel,
                targetLevel: input.targetLevel,
                targetDate,
                milestones: {
                    create: input.milestones.map((m) => ({
                        title: m.title.slice(0, 150),
                        description: m.description?.slice(0, 500),
                    })),
                },
                history: {
                    create: {
                        percentage: 0,
                        note: "AI learning roadmap saved",
                    },
                },
            },
            include: {
                skill: true,
                milestones: { orderBy: { createdAt: "asc" } },
            },
        });
    });
}
async function toggleRoadmapMilestoneService(userId, milestoneId) {
    const milestone = await database_1.default.progressMilestone.findFirst({
        where: {
            milestoneId,
            progress: { userId },
        },
        include: {
            progress: {
                include: { milestones: true },
            },
        },
    });
    if (!milestone) {
        throw new Error("Milestone not found");
    }
    const nextStatus = milestone.status === "COMPLETED" ? "PENDING" : "COMPLETED";
    return database_1.default.$transaction(async (tx) => {
        await tx.progressMilestone.update({
            where: { milestoneId },
            data: {
                status: nextStatus,
                completedAt: nextStatus === "COMPLETED" ? new Date() : null,
            },
        });
        const allMilestones = await tx.progressMilestone.findMany({
            where: { progressId: milestone.progressId },
        });
        const completedCount = allMilestones.filter((m) => m.status === "COMPLETED").length;
        const percentage = allMilestones.length
            ? Math.round((completedCount / allMilestones.length) * 100)
            : 0;
        const progressStatus = percentage === 100
            ? "COMPLETED"
            : percentage > 0
                ? "IN_PROGRESS"
                : "NOT_STARTED";
        const updatedProgress = await tx.learningProgress.update({
            where: { progressId: milestone.progressId },
            data: {
                progressPercentage: percentage,
                status: progressStatus,
                history: {
                    create: {
                        percentage,
                        note: nextStatus === "COMPLETED"
                            ? `Completed milestone: ${milestone.title}`
                            : `Reopened milestone: ${milestone.title}`,
                    },
                },
            },
            include: {
                skill: true,
                milestones: { orderBy: { createdAt: "asc" } },
            },
        });
        return updatedProgress;
    });
}
