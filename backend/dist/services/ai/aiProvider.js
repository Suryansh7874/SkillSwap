"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SKILL_GRAPH = exports.PROFICIENCY_RANK = void 0;
exports.normalizeSkillName = normalizeSkillName;
exports.findSkillGraphKey = findSkillGraphKey;
exports.computeSkillAffinity = computeSkillAffinity;
exports.getAIProviderStatus = getAIProviderStatus;
exports.generateStructuredJSON = generateStructuredJSON;
exports.PROFICIENCY_RANK = {
    BEGINNER: 1,
    INTERMEDIATE: 2,
    ADVANCED: 3,
};
/**
 * Curated skill taxonomy & progression graph used for semantic similarity,
 * next-skill recommendations, and roadmap prerequisites.
 */
exports.SKILL_GRAPH = {
    javascript: {
        aliases: ["js", "ecmascript", "es6", "vanilla js"],
        category: "Programming",
        related: ["TypeScript", "React", "Node.js", "HTML/CSS", "Web Development"],
        nextSkills: ["React", "Node.js", "TypeScript"],
        prerequisites: [],
    },
    typescript: {
        aliases: ["ts"],
        category: "Programming",
        related: ["JavaScript", "React", "Node.js", "Next.js"],
        nextSkills: ["React", "Node.js", "Next.js"],
        prerequisites: ["JavaScript"],
    },
    react: {
        aliases: ["reactjs", "react.js", "frontend"],
        category: "Web Development",
        related: ["JavaScript", "TypeScript", "Next.js", "UI/UX Design", "Node.js"],
        nextSkills: ["TypeScript", "Next.js", "Node.js", "UI/UX Design"],
        prerequisites: ["JavaScript"],
    },
    "node.js": {
        aliases: ["nodejs", "node", "express", "backend"],
        category: "Web Development",
        related: ["JavaScript", "TypeScript", "PostgreSQL", "React", "SQL"],
        nextSkills: ["TypeScript", "PostgreSQL", "Docker", "System Design"],
        prerequisites: ["JavaScript"],
    },
    python: {
        aliases: ["py", "python3"],
        category: "Programming",
        related: ["Machine Learning", "Data Science", "FastAPI", "Django", "SQL"],
        nextSkills: ["Machine Learning", "Data Science", "SQL"],
        prerequisites: [],
    },
    "machine learning": {
        aliases: ["ml", "ai", "deep learning", "ai/ml"],
        category: "AI/ML",
        related: ["Python", "Data Science", "Statistics", "SQL", "PyTorch"],
        nextSkills: ["Deep Learning", "Data Science", "MLOps"],
        prerequisites: ["Python"],
    },
    "ui/ux design": {
        aliases: ["ui/ux", "ui design", "ux design", "figma", "product design"],
        category: "Design",
        related: ["React", "Figma", "Frontend", "Public Speaking"],
        nextSkills: ["React", "Design Systems", "User Research"],
        prerequisites: [],
    },
    "c++": {
        aliases: ["cpp", "dsa", "competitive programming"],
        category: "Programming",
        related: ["Data Structures & Algorithms", "Python", "Java", "System Design"],
        nextSkills: ["Data Structures & Algorithms", "System Design", "Python"],
        prerequisites: [],
    },
    "public speaking": {
        aliases: ["communication", "presentation", "storytelling"],
        category: "Communication",
        related: ["Leadership", "Product Management", "UI/UX Design"],
        nextSkills: ["Leadership", "Product Management"],
        prerequisites: [],
    },
    sql: {
        aliases: ["postgresql", "mysql", "databases", "prisma"],
        category: "Data & Analytics",
        related: ["Python", "Node.js", "Data Science", "Machine Learning"],
        nextSkills: ["Data Science", "System Design", "Node.js"],
        prerequisites: [],
    },
    "data science": {
        aliases: ["data analytics", "pandas", "data analysis"],
        category: "Data & Analytics",
        related: ["Python", "Machine Learning", "SQL"],
        nextSkills: ["Machine Learning", "SQL"],
        prerequisites: ["Python"],
    },
};
function normalizeSkillName(name) {
    return name.trim().toLowerCase();
}
function findSkillGraphKey(name) {
    const normalized = normalizeSkillName(name);
    if (exports.SKILL_GRAPH[normalized])
        return normalized;
    for (const [key, entry] of Object.entries(exports.SKILL_GRAPH)) {
        if (entry.aliases.some((alias) => alias === normalized)) {
            return key;
        }
        if (normalized.includes(key) ||
            key.includes(normalized) ||
            entry.aliases.some((alias) => normalized.includes(alias) || alias.includes(normalized))) {
            return key;
        }
    }
    return null;
}
/**
 * Computes semantic affinity in [0, 1] between two skills using exact match,
 * curated graph relations, shared category, and token overlap.
 */
function computeSkillAffinity(skillA, skillB) {
    if (skillA.skillId && skillB.skillId && skillA.skillId === skillB.skillId) {
        return { score: 1, reason: `Exact skill match (${skillA.name})` };
    }
    const normA = normalizeSkillName(skillA.name);
    const normB = normalizeSkillName(skillB.name);
    if (normA === normB) {
        return { score: 1, reason: `Exact skill match (${skillA.name})` };
    }
    const keyA = findSkillGraphKey(skillA.name);
    const keyB = findSkillGraphKey(skillB.name);
    if (keyA && keyB) {
        if (keyA === keyB) {
            return { score: 0.9, reason: `Equivalent skill (${skillA.name} ≈ ${skillB.name})` };
        }
        const relatedA = exports.SKILL_GRAPH[keyA].related.map(normalizeSkillName);
        const relatedB = exports.SKILL_GRAPH[keyB].related.map(normalizeSkillName);
        if (relatedA.includes(keyB) || relatedB.includes(keyA)) {
            return {
                score: 0.6,
                reason: `Complementary stack (${skillB.name} complements ${skillA.name})`,
            };
        }
    }
    if (normA.includes(normB) || normB.includes(normA)) {
        return {
            score: 0.55,
            reason: `Close topic overlap (${skillB.name} & ${skillA.name})`,
        };
    }
    if (skillA.category &&
        skillB.category &&
        skillA.category.trim().toLowerCase() === skillB.category.trim().toLowerCase()) {
        return {
            score: 0.35,
            reason: `Same domain (${skillA.category})`,
        };
    }
    return { score: 0, reason: null };
}
function getAIProviderStatus() {
    if (process.env.GEMINI_API_KEY) {
        return { configured: true, provider: "gemini" };
    }
    if (process.env.OPENAI_API_KEY) {
        return { configured: true, provider: "openai" };
    }
    return { configured: false, provider: "local-engine" };
}
function stripJsonFences(text) {
    const trimmed = text.trim();
    if (trimmed.startsWith("```")) {
        return trimmed
            .replace(/^```(?:json)?\s*/i, "")
            .replace(/```$/i, "")
            .trim();
    }
    return trimmed;
}
async function callGeminiJSON(prompt, systemPrompt) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey)
        return null;
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(12000),
        body: JSON.stringify({
            systemInstruction: {
                parts: [{ text: systemPrompt }],
            },
            contents: [
                {
                    role: "user",
                    parts: [{ text: prompt }],
                },
            ],
            generationConfig: {
                temperature: 0.4,
                responseMimeType: "application/json",
            },
        }),
    });
    if (!response.ok) {
        throw new Error(`Gemini API returned ${response.status}`);
    }
    const json = (await response.json());
    const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText)
        return null;
    return JSON.parse(stripJsonFences(rawText));
}
async function callOpenAIJSON(prompt, systemPrompt) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey)
        return null;
    const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
        },
        signal: AbortSignal.timeout(12000),
        body: JSON.stringify({
            model,
            temperature: 0.4,
            response_format: { type: "json_object" },
            messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: prompt },
            ],
        }),
    });
    if (!response.ok) {
        throw new Error(`OpenAI API returned ${response.status}`);
    }
    const json = (await response.json());
    const rawText = json.choices?.[0]?.message?.content;
    if (!rawText)
        return null;
    return JSON.parse(stripJsonFences(rawText));
}
/**
 * Attempts structured JSON generation via Gemini or OpenAI when configured,
 * falling back cleanly to the deterministic local intelligence engine.
 */
async function generateStructuredJSON(prompt, systemPrompt, fallback) {
    const status = getAIProviderStatus();
    if (status.provider === "gemini") {
        try {
            const result = await callGeminiJSON(prompt, systemPrompt);
            if (result) {
                return { data: result, source: "gemini" };
            }
        }
        catch (error) {
            console.warn("Gemini AI call failed, falling back to local engine:", error instanceof Error ? error.message : error);
        }
    }
    else if (status.provider === "openai") {
        try {
            const result = await callOpenAIJSON(prompt, systemPrompt);
            if (result) {
                return { data: result, source: "openai" };
            }
        }
        catch (error) {
            console.warn("OpenAI call failed, falling back to local engine:", error instanceof Error ? error.message : error);
        }
    }
    return { data: fallback(), source: "local-engine" };
}
