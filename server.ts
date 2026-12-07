import "dotenv/config";
import fs from "fs";
import express, { type NextFunction, type Request, type Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import { getApp, getApps, initializeApp as initializeAdminApp } from "firebase-admin/app";
import { getAuth as getAdminAuth } from "firebase-admin/auth";
import { z } from "zod";
import {
  ApiConfigError,
  classifyGeminiError,
  DailyQuotaGuard,
  evaluateRoleFromDecodedToken,
  executeWithBackoff,
  MAX_GEMINI_ATTEMPTS,
  ServerResponseCache,
  type EvaluatedUserRole,
} from "./server-helpers.ts";
import { inferRelevantCategories } from "./src/data/careerDomains.ts";
import { findRecommendedLessonForTopic } from "./src/data/teluguLearning.ts";

const VERIFIED_OFFICIAL_PORTALS = [
  {
    name: "National Career Service",
    url: "https://www.ncs.gov.in/",
    description:
      "Official Government of India career portal for students, fresh graduates, and entry-level job seekers.",
  },
  {
    name: "NCS Job Search and Internship Search",
    url: "https://www.ncs.gov.in/Pmis-jobList",
    description:
      "Search live entry-level jobs, internships, and PMIS openings across engineering and graduate categories.",
  },
  {
    name: "AICTE National Internship Portal",
    url: "https://internship.aicte-india.org/",
    description:
      "Official AICTE portal listing technical, engineering, software, core, and public-sector student internships.",
  },
];

function buildServerDayBreakdown(
  dayTask: { title: string; action: string; category: string },
  dailyMinutes: number,
  role: string,
  branch: string
) {
  const total = Math.max(30, Math.min(480, Math.round(dailyMinutes || 240)));
  const q1 = Math.floor(total / 4);
  const q2 = Math.floor(total / 4);
  const q3 = Math.floor(total / 4);
  const q4 = total - q1 - q2 - q3;
  return [
    {
      label: "Video learning",
      minutes: q1,
      task: `Watch the recommended Telugu YouTube lesson or guided explanation for "${dayTask.title}" (${branch || role}).`,
    },
    {
      label: "Concept understanding",
      minutes: q2,
      task: `Review key definitions, important concepts, and syntax/formulas for "${dayTask.title}".`,
    },
    {
      label: "Practical work",
      minutes: q3,
      task: dayTask.action,
    },
    {
      label: "Revision and testing",
      minutes: q4,
      task: `Take today's practice test, inspect explanations for any mistakes, and summarize interview talking points for ${role}.`,
    },
  ];
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = "gemini-4-hydrogen";

const dailyQuotaGuard = new DailyQuotaGuard();
const aiCache = new ServerResponseCache<unknown>(15 * 60 * 1000, 120);

function getFirebaseProjectId(): string | null {
  try {
    const configPath = path.resolve(__dirname, "firebase-applet-config.json");
    if (!fs.existsSync(configPath)) return null;
    const parsed = JSON.parse(fs.readFileSync(configPath, "utf-8")) as { projectId?: string };
    const projectId = (parsed.projectId || "").trim();
    if (!projectId || projectId === "remixed-project-id") return null;
    return projectId;
  } catch {
    return null;
  }
}

function getFirebaseAdminAuth() {
  const projectId = getFirebaseProjectId();
  if (!projectId) {
    throw new Error("Firebase projectId is not configured.");
  }
  const adminApp = getApps().length ? getApp() : initializeAdminApp({ projectId });
  return getAdminAuth(adminApp);
}

type AuthenticatedRequest = Request & { evaluatedRole?: EvaluatedUserRole };

async function requireFirebaseAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    res.status(401).json({
      error: "Authentication required. Missing Bearer Firebase ID token.",
    });
    return;
  }
  const token = authHeader.slice(7).trim();
  if (!token) {
    res.status(401).json({
      error: "Authentication required. Empty Firebase ID token.",
    });
    return;
  }
  try {
    const decoded = await getFirebaseAdminAuth().verifyIdToken(token);
    req.evaluatedRole = evaluateRoleFromDecodedToken({
      uid: decoded.uid,
      email: decoded.email ?? null,
      email_verified: decoded.email_verified === true,
      role: decoded.role,
      admin: decoded.admin,
    });
    next();
  } catch {
    res.status(401).json({
      error: "Invalid or expired Firebase session token. Please sign in again.",
    });
  }
}

function requirePdfAdminRole(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.evaluatedRole?.isAdmin) {
    res.status(403).json({
      error:
        "Administrator access denied. Only the designated administrator account may perform Course PDF management operations.",
      role: req.evaluatedRole?.role || "student",
    });
    return;
  }
  next();
}

const AdminVerifyActionSchema = z.object({
  action: z.enum([
    "upload_pdf",
    "edit_pdf",
    "publish_pdf",
    "unpublish_pdf",
    "delete_pdf",
    "manage_branch",
    "manage_subject",
    "manage_semester",
    "manage_request",
  ]),
});

function getConfiguredApiKey(): string {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new ApiConfigError(
      "Gemini API key is not configured on the server. Please configure GEMINI_API_KEY in Settings > Secrets."
    );
  }
  return apiKey;
}

function getAiClient(): GoogleGenAI {
  const apiKey = getConfiguredApiKey();
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

const ProfileSchema = z.object({
  displayName: z.string().trim().max(80).default("Student"),
  educationLevel: z.string().trim().max(80),
  degree: z.string().trim().max(80),
  branch: z.string().trim().max(100),
  specialization: z.string().trim().max(120).optional().default(""),
  graduationYear: z.string().trim().max(16),
  skills: z.array(z.string().trim().max(50)).max(35),
  interests: z.array(z.string().trim().max(60)).max(20),
  targetRole: z.string().trim().min(2).max(120),
  workType: z.string().trim().max(40),
  preferredLocation: z.string().trim().max(100).optional().default("Flexible"),
  weeklyHours: z.number().min(1).max(80).optional().default(28),
});

const ClarifyRequestSchema = z.object({
  mode: z.enum(["skill-gap", "roadmap", "guidance"]),
  profile: ProfileSchema,
  targetRoleOverride: z.string().trim().max(120).optional(),
  topic: z.string().trim().max(300).optional(),
});

const QuestionAnswerSchema = z.object({
  question: z.string().trim().max(240),
  answer: z.string().trim().max(500),
});

const SkillGapRequestSchema = z.object({
  profile: ProfileSchema,
  targetRole: z.string().trim().min(2).max(120),
  clarifications: z.array(QuestionAnswerSchema).max(6).default([]),
});

const RoadmapRequestSchema = z.object({
  profile: ProfileSchema,
  targetRole: z.string().trim().min(2).max(120),
  dailyMinutes: z.number().min(30).max(480).optional(),
  missingSkills: z.array(z.string().trim().max(60)).max(15).default([]),
  clarifications: z.array(QuestionAnswerSchema).max(6).default([]),
});

const GuidanceRequestSchema = z.object({
  profile: ProfileSchema,
  targetRole: z.string().trim().min(2).max(120).optional(),
  existingSkills: z.array(z.string().trim().max(50)).max(35).optional(),
  question: z.string().trim().min(3).max(600),
  opportunityContext: z
    .object({
      title: z.string().trim().max(140),
      organization: z.string().trim().max(120).optional().default("Official Portal / Template"),
      requiredSkills: z.array(z.string().trim().max(50)).max(15).optional().default([]),
      eligibility: z.string().trim().max(220).optional().default("Per official listing criteria"),
    })
    .optional(),
  clarifications: z.array(QuestionAnswerSchema).max(6).default([]),
});

const PracticeTestRequestSchema = z.object({
  branch: z.string().trim().min(2).max(120),
  topic: z.string().trim().min(2).max(160),
  testType: z.enum(["daily", "topic", "branch", "weekly", "monthly", "coding", "numerical"]),
  difficulty: z.enum(["Beginner", "Intermediate", "Advanced"]),
  roadmapDay: z.number().int().min(1).max(30).optional(),
  weekNumber: z.number().int().min(1).max(4).optional(),
});

const QuerySolverRequestSchema = z.object({
  profile: ProfileSchema,
  question: z.string().trim().min(2).max(2000),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().max(12000),
      })
    )
    .max(24)
    .default([]),
});

const BASE_CAREER_SYSTEM_INSTRUCTION = `You are CareerCompass AI, an ethical, practical, and encouraging career readiness advisor for college students, fresh graduates, and entry-level job seekers.
Core rules you must ALWAYS follow:
1. Never guarantee employment, interview selection, internship offers, or salary outcomes. Use realistic, honest, empowering language focused on skill building and preparation.
2. Never invent fake job postings, company openings, recruiters, deadlines, or fake external URLs. Never present AI-generated sample roles as real vacancies. Only recommend well-known, legitimate, public learning platforms (e.g., MDN Web Docs, freeCodeCamp, roadmap.sh, CS50, Kaggle Learn, official React/Python/Node.js documentation, LeetCode/Exercism, GitHub Skills).
3. Keep all recommendations concrete, measurable, and tailored to the student's actual degree, branch, existing skills, and available weekly hours.
4. Never ask for or output sensitive personal identifiers (passwords, government IDs, phone numbers, home addresses).
5. Return valid JSON matching the exact requested schema.`;

function handleGeminiError(res: Response, err: unknown) {
  const classified = classifyGeminiError(err);

  if (classified.isDailyQuota) {
    try {
      const apiKey = getConfiguredApiKey();
      dailyQuotaGuard.markExhausted(apiKey, classified.retryAfterSeconds);
    } catch {
      // Ignore if key not configured
    }
  }

  if (classified.httpStatus === 500) {
    console.error("Gemini route error:", err);
  }

  if (classified.retryAfterSeconds > 0) {
    res.setHeader("Retry-After", String(classified.retryAfterSeconds));
  }

  res.status(classified.httpStatus).json({
    error: classified.userMessage,
    code: classified.code,
    retryAfterSeconds: classified.retryAfterSeconds,
  });
}

async function generateJsonWithRetry<T>(params: {
  cacheKey?: string;
  prompt: string;
  systemInstruction: string;
  responseSchema: Record<string, unknown>;
  thinkingLevel?: ThinkingLevel;
}): Promise<T> {
  if (params.cacheKey) {
    const cached = aiCache.get(params.cacheKey) as T | null;
    if (cached) {
      return cached;
    }
  }

  const apiKey = getConfiguredApiKey();
  const dailyBlockedSeconds = dailyQuotaGuard.getRemainingSeconds(apiKey);
  if (dailyBlockedSeconds > 0) {
    const err = new Error(
      `Daily quota exhausted. Retry in ${dailyBlockedSeconds}s`
    ) as Error & { status?: number };
    err.status = 429;
    throw err;
  }

  const ai = getAiClient();

  const parsed = await executeWithBackoff<T>(
    async () => {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: params.prompt,
        config: {
          systemInstruction: params.systemInstruction,
          responseMimeType: "application/json",
          responseSchema: params.responseSchema,
          thinkingConfig: {
            thinkingLevel: params.thinkingLevel ?? ThinkingLevel.LOW,
          },
        },
      });
      const raw = (response.text ?? "").trim();
      if (!raw) {
        throw new Error("Empty AI response received.");
      }
      return JSON.parse(raw) as T;
    },
    {
      maxAttempts: MAX_GEMINI_ATTEMPTS,
      baseDelayMs: 900,
    }
  );

  if (params.cacheKey) {
    aiCache.set(params.cacheKey, parsed);
  }

  return parsed;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "256kb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({
      status: "ok",
      aiConfigured: Boolean(
        process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "MY_GEMINI_API_KEY"
      ),
    });
  });

  app.get(
    "/api/auth/role",
    requireFirebaseAuth,
    (req: AuthenticatedRequest, res: Response) => {
      res.json(req.evaluatedRole);
    }
  );

  app.post(
    "/api/admin/verify-action",
    requireFirebaseAuth,
    requirePdfAdminRole,
    (req: AuthenticatedRequest, res: Response) => {
      const parsed = AdminVerifyActionSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: "Invalid administrator action payload." });
        return;
      }
      res.json({
        authorized: true,
        uid: req.evaluatedRole!.uid,
        role: req.evaluatedRole!.role,
        reason: req.evaluatedRole!.reason,
        action: parsed.data.action,
      });
    }
  );

  app.post("/api/ai/clarify", async (req: Request, res: Response) => {
    const parsed = ClarifyRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Invalid request parameters.",
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { mode, profile, targetRoleOverride, topic } = parsed.data;
    const role = targetRoleOverride?.trim() || profile.targetRole;
    const cacheKey = `clarify:${JSON.stringify({
      mode,
      role: role.toLowerCase(),
      skills: profile.skills.map((s) => s.toLowerCase()).sort(),
      edu: profile.educationLevel,
      hours: profile.weeklyHours,
      topic: (topic ?? "").trim().toLowerCase(),
    })}`;

    const prompt = `Generate 3 concise, high-value clarifying questions to ask this student BEFORE giving ${
      mode === "skill-gap"
        ? "a skill-gap analysis"
        : mode === "roadmap"
        ? "a 30-day learning and preparation roadmap"
        : "personalized career guidance"
    }.

Student Profile:
- Education: ${profile.educationLevel}, ${profile.degree} (${profile.branch}), Graduating ${profile.graduationYear}
- Current Skills: ${profile.skills.join(", ") || "None listed yet"}
- Interests: ${profile.interests.join(", ") || "General tech/career"}
- Target Role: ${role}
- Work Preference: ${profile.workType} (${profile.weeklyHours} hrs/week available)
${topic ? `- Specific Topic/Goal: ${topic}` : ""}

Make each question practical, beginner-friendly, and provide 3–4 quick selectable options so the student can click or customize an answer.`;

    try {
      const result = await generateJsonWithRetry<{
        introNote: string;
        questions: Array<{
          id: string;
          question: string;
          placeholder: string;
          suggestedOptions: string[];
        }>;
      }>({
        cacheKey,
        prompt,
        systemInstruction: BASE_CAREER_SYSTEM_INSTRUCTION,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            introNote: {
              type: Type.STRING,
              description:
                "1-sentence warm note explaining why answering these helps personalize recommendations.",
            },
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  question: { type: Type.STRING },
                  placeholder: { type: Type.STRING },
                  suggestedOptions: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: ["id", "question", "placeholder", "suggestedOptions"],
              },
            },
          },
          required: ["introNote", "questions"],
        },
      });
      res.json(result);
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  app.post("/api/ai/skill-gap", async (req: Request, res: Response) => {
    const parsed = SkillGapRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Please check your profile and target role inputs.",
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { profile, targetRole, clarifications } = parsed.data;
    const derivedCategories = inferRelevantCategories(
      targetRole,
      profile.branch,
      profile.interests
    );
    const cacheKey = `skill-gap:v2:${JSON.stringify({
      role: targetRole.trim().toLowerCase(),
      skills: profile.skills.map((s) => s.toLowerCase()).sort(),
      edu: profile.educationLevel,
      degree: profile.degree,
      branch: profile.branch,
      interests: profile.interests.map((i) => i.toLowerCase()).sort(),
      clarifications,
    })}`;

    const clarificationBlock =
      clarifications.length > 0
        ? clarifications.map((c, idx) => `${idx + 1}. Q: ${c.question}\n   A: ${c.answer}`).join("\n")
        : "No additional clarifications provided.";

    const prompt = `Perform a structured, honest Skill Gap Analysis comparing this student's career profile to entry-level expectations for: "${targetRole}".

Student Profile:
- Education Stage: ${profile.educationLevel}
- Degree & Branch / Domain: ${profile.degree} in ${profile.branch} (Class of ${profile.graduationYear})
- Current Listed Skills: ${profile.skills.join(", ") || "None listed yet"}
- Career Interests: ${profile.interests.join(", ") || "Not specified"}
- Preferred Work Type: ${profile.workType}

Student's Clarifying Answers:
${clarificationBlock}

Provide:
1. A realistic, encouraging current skills & readiness summary (2-3 sentences referencing their ${profile.branch} background, no fake percentage guarantees or job promises).
2. Matched strengths from their current skills (with how they apply to ${targetRole}).
3. 5 to 6 missing or recommended skills categorized as "Essential" or "Recommended", explaining clearly WHY each skill is important, listing 2 concrete suggested learning activities, and 2 beginner-friendly, reputable free learning resources (name + platform + real root/docs URL like https://developer.mozilla.org or https://roadmap.sh or https://www.freecodecamp.org or https://www.kaggle.com/learn).
4. recommendedSkills: concise list of skill names recommended to learn next.
5. readinessSuggestions: 3–4 practical job-readiness improvement suggestions (portfolio, resume, project framing, interview readiness tailored to ${profile.branch} and ${targetRole}).
6. nextSteps: 3–4 beginner-friendly immediate next steps.
7. projectIdeas: 2 practical portfolio mini-project ideas tailored to their background that demonstrate those missing skills.
8. An explicit ethical reminder that skill readiness improves preparation but does not guarantee hiring or interview outcomes.`;

    try {
      const result = await generateJsonWithRetry<Record<string, unknown>>({
        cacheKey,
        prompt,
        systemInstruction: BASE_CAREER_SYSTEM_INSTRUCTION,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            targetRole: { type: Type.STRING },
            readinessSummary: { type: Type.STRING },
            matchedSkills: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  skill: { type: Type.STRING },
                  relevance: { type: Type.STRING },
                },
                required: ["skill", "relevance"],
              },
            },
            missingSkills: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  skill: { type: Type.STRING },
                  priority: { type: Type.STRING },
                  whyItMatters: { type: Type.STRING },
                  estimatedHours: { type: Type.INTEGER },
                  learningActivities: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  resources: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        title: { type: Type.STRING },
                        provider: { type: Type.STRING },
                        url: { type: Type.STRING },
                        format: { type: Type.STRING },
                      },
                      required: ["title", "provider", "url", "format"],
                    },
                  },
                },
                required: [
                  "skill",
                  "priority",
                  "whyItMatters",
                  "estimatedHours",
                  "learningActivities",
                  "resources",
                ],
              },
            },
            recommendedSkills: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            readinessSuggestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            nextSteps: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            projectIdeas: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  skillsPracticed: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: ["title", "description", "skillsPracticed"],
              },
            },
            disclaimer: { type: Type.STRING },
          },
          required: [
            "targetRole",
            "readinessSummary",
            "matchedSkills",
            "missingSkills",
            "recommendedSkills",
            "readinessSuggestions",
            "nextSteps",
            "projectIdeas",
            "disclaimer",
          ],
        },
      });
      res.json({
        ...result,
        branchUsed: profile.branch,
        relevantCategories: derivedCategories,
        recommendedPortals: VERIFIED_OFFICIAL_PORTALS.map((portal) => ({
          ...portal,
          description: `${portal.description} Recommended categories: ${derivedCategories
            .slice(0, 3)
            .join(", ")}.`,
        })),
      });
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  app.post("/api/ai/roadmap", async (req: Request, res: Response) => {
    const parsed = RoadmapRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Invalid roadmap request inputs.",
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { profile, targetRole, dailyMinutes, missingSkills, clarifications } = parsed.data;
    const effectiveDailyMinutes = Math.max(30, Math.min(480, Math.round(dailyMinutes ?? 240)));
    const totalPlannedHours = Math.round(((effectiveDailyMinutes * 30) / 60) * 10) / 10;
    const dailyHoursText = `${Math.round((effectiveDailyMinutes / 60) * 10) / 10} hours`;

    const cacheKey = `roadmap:v3:${JSON.stringify({
      role: targetRole.trim().toLowerCase(),
      branch: profile.branch.trim().toLowerCase(),
      skills: profile.skills.map((s) => s.toLowerCase()).sort(),
      missing: missingSkills.map((s) => s.toLowerCase()).sort(),
      dailyMinutes: effectiveDailyMinutes,
      clarifications,
    })}`;

    const clarificationBlock =
      clarifications.length > 0
        ? clarifications.map((c, idx) => `${idx + 1}. Q: ${c.question}\n   A: ${c.answer}`).join("\n")
        : "No additional clarifications provided.";

    const sharedContext = `Target Role: "${targetRole}"
Student Context:
- Education: ${profile.educationLevel}, ${profile.degree} (${profile.branch}${profile.specialization ? `, Specialisation: ${profile.specialization}` : ""}), Graduating ${profile.graduationYear}
- Existing Skills: ${profile.skills.join(", ") || "Beginner baseline"}
- Priority Missing Skills: ${missingSkills.join(", ") || "Core role foundations, portfolio project, and interview readiness"}
- Daily Available Learning Time: ${dailyHoursText} (${effectiveDailyMinutes} minutes/day)
- Total Planned Learning Time: ${totalPlannedHours} hours over 30 days
Student Clarifications:
${clarificationBlock}
Style rules: Keep each day's title concise (4-7 words), action to 1 crisp sentence fitting a ${dailyHoursText}/day schedule, measurableOutcome to 1 short deliverable phrase, and include 2 learningObjectives, 3 importantConcepts, and 1 concise practicalExercise specific to ${profile.branch}.`;

    const singleWeekSchema = {
      type: Type.OBJECT,
      properties: {
        weekNumber: { type: Type.INTEGER },
        theme: { type: Type.STRING },
        measurableGoal: { type: Type.STRING },
        focusSkills: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        days: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              day: { type: Type.INTEGER },
              title: { type: Type.STRING },
              action: { type: Type.STRING },
              measurableOutcome: { type: Type.STRING },
              estimatedMinutes: { type: Type.INTEGER },
              category: { type: Type.STRING },
              learningObjectives: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              importantConcepts: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              practicalExercise: { type: Type.STRING },
            },
            required: [
              "day",
              "title",
              "action",
              "measurableOutcome",
              "estimatedMinutes",
              "category",
              "learningObjectives",
              "importantConcepts",
              "practicalExercise",
            ],
          },
        },
      },
      required: ["weekNumber", "theme", "measurableGoal", "focusSkills", "days"],
    };

    const prompt = `Create a structured, realistic 30-Day Personalized Career Roadmap for a student targeting: "${targetRole}" in "${profile.branch}".

${sharedContext}

Requirements:
- Return exactly 4 Weeks covering all 30 days (Day 1 through Day 30):
  - Week 1 (Days 1–7): theme "Fundamentals"
  - Week 2 (Days 8–14): theme "Core Skills"
  - Week 3 (Days 15–21): theme "Practical Projects"
  - Week 4 (Days 22–30): theme "Portfolio and Career Preparation"
- Set each day's estimatedMinutes to ${effectiveDailyMinutes} (${dailyHoursText}/day, split across Video learning, Concept understanding, Practical work, and Revision and testing).
- Include domain-specific progression tailored to ${profile.branch} (for example, AI & ML starts with Python foundations before ML/DL; Civil/Mech/EEE/ECE cover core engineering topics first).
- Include an honest guidance disclaimer noting this plan supports preparation without guaranteeing hiring outcomes.`;

    try {
      const result = await generateJsonWithRetry<{
        title: string;
        targetRole: string;
        overview: string;
        weeks: Array<{
          weekNumber: number;
          theme: string;
          measurableGoal: string;
          focusSkills: string[];
          days: Array<{
            day: number;
            title: string;
            action: string;
            measurableOutcome: string;
            estimatedMinutes: number;
            category: string;
            learningObjectives?: string[];
            importantConcepts?: string[];
            practicalExercise?: string;
          }>;
        }>;
        disclaimer: string;
      }>({
        cacheKey,
        prompt,
        systemInstruction: BASE_CAREER_SYSTEM_INSTRUCTION,
        thinkingLevel: ThinkingLevel.LOW,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            targetRole: { type: Type.STRING },
            overview: { type: Type.STRING },
            weeks: {
              type: Type.ARRAY,
              items: singleWeekSchema,
            },
            disclaimer: { type: Type.STRING },
          },
          required: ["title", "targetRole", "overview", "weeks", "disclaimer"],
        },
      });

      const weekThemeDefaults: Record<number, string> = {
        1: "Fundamentals",
        2: "Core Skills",
        3: "Practical Projects",
        4: "Portfolio and Career Preparation",
      };

      const normalizedWeeks = (Array.isArray(result.weeks) ? result.weeks : []).map((w) => ({
        ...w,
        theme: weekThemeDefaults[w.weekNumber] || w.theme,
        days: (Array.isArray(w.days) ? w.days : []).map((d) => ({
          ...d,
          estimatedMinutes: effectiveDailyMinutes,
          learningObjectives:
            Array.isArray(d.learningObjectives) && d.learningObjectives.length > 0
              ? d.learningObjectives
              : [`Understand core principles of ${d.title}.`, `Apply ${d.title} to ${targetRole}.`],
          importantConcepts:
            Array.isArray(d.importantConcepts) && d.importantConcepts.length > 0
              ? d.importantConcepts
              : [`Core terminology for ${d.title}`, `Practical edge cases`],
          practicalExercise: d.practicalExercise || d.action,
          recommendedLesson: findRecommendedLessonForTopic(d.title, profile.branch),
          timeBreakdown: buildServerDayBreakdown(d, effectiveDailyMinutes, targetRole, profile.branch),
        })),
      }));

      res.json({
        ...result,
        dailyMinutes: effectiveDailyMinutes,
        totalDays: 30,
        totalPlannedHours,
        weeks: normalizedWeeks,
      });
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  app.post("/api/ai/guidance", async (req: Request, res: Response) => {
    const parsed = GuidanceRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Please enter a valid career question (3 to 600 characters).",
      });
      return;
    }

    const { profile, targetRole, existingSkills, question, opportunityContext, clarifications } =
      parsed.data;
    const effectiveRole = targetRole?.trim() || profile.targetRole;
    const effectiveSkills = existingSkills ?? profile.skills;
    const cacheKey = `guidance:${JSON.stringify({
      role: effectiveRole.toLowerCase(),
      skills: effectiveSkills.map((s) => s.toLowerCase()).sort(),
      question: question.trim().toLowerCase(),
      opp: opportunityContext?.title ?? "",
      clarifications,
    })}`;

    const clarificationBlock =
      clarifications.length > 0
        ? clarifications.map((c, idx) => `${idx + 1}. Q: ${c.question}\n   A: ${c.answer}`).join("\n")
        : "";

    const prompt = `Provide structured, practical career guidance for this student.

Student Profile:
- Education: ${profile.educationLevel}, ${profile.degree} (${profile.branch}), Graduating ${profile.graduationYear}
- Existing Skills: ${effectiveSkills.join(", ") || "None listed"}
- Target Role: ${effectiveRole}
- Preferred Work Type: ${profile.workType}

${
  opportunityContext
    ? `Selected Opportunity Context (treat as preparation target only, never as a guaranteed or verified vacancy):
- Role: ${opportunityContext.title} at ${opportunityContext.organization}
- Required Skills: ${opportunityContext.requiredSkills.join(", ")}
- Eligibility: ${opportunityContext.eligibility}`
    : ""
}

${clarificationBlock ? `Clarifying Context from Student:\n${clarificationBlock}\n` : ""}
Student Question: ${question}

Return:
1. A clear direct answer (2-3 concise paragraphs) tailored to their target role (${effectiveRole}) and existing skills.
2. 3-4 specific skill recommendations they should build or deepen next (skill name, priority: Essential or Recommended, and practical reason).
3. 3-5 concrete actionable tasks they can complete this week.
4. 2 follow-up questions the student can explore next.
5. A brief ethical disclaimer stating that AI guidance supports preparation and does not guarantee employment or selection outcomes.`;

    try {
      const result = await generateJsonWithRetry({
        cacheKey,
        prompt,
        systemInstruction: BASE_CAREER_SYSTEM_INSTRUCTION,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summaryAnswer: { type: Type.STRING },
            skillRecommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  skill: { type: Type.STRING },
                  priority: { type: Type.STRING },
                  reason: { type: Type.STRING },
                },
                required: ["skill", "priority", "reason"],
              },
            },
            actionSteps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  stepTitle: { type: Type.STRING },
                  detail: { type: Type.STRING },
                },
                required: ["stepTitle", "detail"],
              },
            },
            followUpQuestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            disclaimer: { type: Type.STRING },
          },
          required: [
            "summaryAnswer",
            "skillRecommendations",
            "actionSteps",
            "followUpQuestions",
            "disclaimer",
          ],
        },
      });
      res.json(result);
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  app.post("/api/ai/practice-test", async (req: Request, res: Response) => {
    const parsed = PracticeTestRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Invalid practice test request parameters.",
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { branch, topic, testType, difficulty, roadmapDay, weekNumber } = parsed.data;
    const isCoreHardware = /eee|electrical|mechanical|civil|ece|ai\s*&\s*ec|robotics|iot/i.test(
      branch
    );
    const cacheKey = `practice-test:v1:${JSON.stringify({
      branch: branch.toLowerCase(),
      topic: topic.toLowerCase(),
      testType,
      difficulty,
      roadmapDay: roadmapDay ?? null,
      weekNumber: weekNumber ?? null,
    })}`;

    const questionCount = testType === "monthly" ? 8 : testType === "weekly" ? 6 : 5;
    const prompt = `Generate a branch-specific, accurate student assessment with ${questionCount} questions.

Target Context:
- Engineering Branch / Domain: ${branch}
- Topic / Focus: ${topic}
- Assessment Type: ${testType}${roadmapDay ? ` (Day ${roadmapDay})` : ""}${
      weekNumber ? ` (Week ${weekNumber})` : ""
    }
- Difficulty Level: ${difficulty}

Strict rules:
1. Every question MUST be directly relevant to "${branch}" and "${topic}" at "${difficulty}" difficulty. Never return generic filler questions.
2. Mix question formats appropriately:
   - Include multiple-choice questions ("mcq") with 4 distinct options and zero-based correctAnswerIndex (0–3).
   ${
     testType === "coding" || (!isCoreHardware && (testType === "daily" || testType === "topic" || testType === "branch"))
       ? '- Include at least 1 practical "coding" exercise with realistic starterCode, 2 testCases (input + expectedOutput), expectedKeywords array, and sampleSolution.'
       : ""
   }
   ${
     testType === "numerical" || isCoreHardware
       ? '- Include at least 2 "numerical" calculation exercises expecting a concise numeric answer in expectedNumericAnswer (e.g., "24" or "0.5").'
       : ""
   }
3. Provide a clear, educational 1–2 sentence explanation for every single question.`;

    try {
      const result = await generateJsonWithRetry<{
        title: string;
        questions: Array<{
          id: string;
          questionType: "mcq" | "coding" | "numerical";
          prompt: string;
          options?: string[];
          correctAnswerIndex?: number;
          expectedNumericAnswer?: string;
          starterCode?: string;
          testCases?: Array<{ input: string; expectedOutput: string }>;
          expectedKeywords?: string[];
          sampleSolution?: string;
          explanation: string;
        }>;
      }>({
        cacheKey,
        prompt,
        systemInstruction: BASE_CAREER_SYSTEM_INSTRUCTION,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  questionType: { type: Type.STRING },
                  prompt: { type: Type.STRING },
                  options: { type: Type.ARRAY, items: { type: Type.STRING } },
                  correctAnswerIndex: { type: Type.INTEGER },
                  expectedNumericAnswer: { type: Type.STRING },
                  starterCode: { type: Type.STRING },
                  testCases: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        input: { type: Type.STRING },
                        expectedOutput: { type: Type.STRING },
                      },
                      required: ["input", "expectedOutput"],
                    },
                  },
                  expectedKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
                  sampleSolution: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                },
                required: ["id", "questionType", "prompt", "explanation"],
              },
            },
          },
          required: ["title", "questions"],
        },
      });

      const normalizedQuestions = (Array.isArray(result.questions) ? result.questions : []).map(
        (q, idx) => {
          const safeType =
            q.questionType === "coding" || q.questionType === "numerical" ? q.questionType : "mcq";
          return {
            ...q,
            id: q.id || `ai-q-${idx + 1}`,
            questionType: safeType,
            options:
              safeType === "mcq"
                ? Array.isArray(q.options) && q.options.length >= 2
                  ? q.options.slice(0, 4)
                  : ["Option A", "Option B", "Option C", "Option D"]
                : undefined,
            correctAnswerIndex:
              safeType === "mcq" && typeof q.correctAnswerIndex === "number"
                ? Math.max(0, Math.min(3, q.correctAnswerIndex))
                : safeType === "mcq"
                ? 0
                : undefined,
          };
        }
      );

      res.json({
        id: `gemini-test-${Date.now()}`,
        title: result.title || `${difficulty} ${topic} Practice Test`,
        topic,
        branch,
        testType,
        difficulty,
        roadmapDay,
        weekNumber,
        questions: normalizedQuestions,
        generatedBy: "gemini",
        disclaimer:
          "Generated dynamically via Gemini AI for study practice. Review explanations to verify conceptual understanding.",
      });
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  app.post("/api/ai/query-solver", async (req: Request, res: Response) => {
    const parsed = QuerySolverRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Please enter a clear educational or career question (at least 2 characters).",
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { profile, question, history } = parsed.data;
    const recentHistory = history.slice(-14);
    const cacheKey = `query-solver:v1:${JSON.stringify({
      branch: profile.branch.toLowerCase(),
      role: profile.targetRole.toLowerCase(),
      question: question.trim().toLowerCase(),
      tail: recentHistory.slice(-4).map((h) => `${h.role}:${h.content.slice(0, 120)}`),
    })}`;

    const historyTranscript =
      recentHistory.length > 0
        ? recentHistory
            .map(
              (m, idx) =>
                `${idx + 1}. ${m.role === "user" ? "Student" : "Mentor"}: ${m.content.slice(
                  0,
                  1800
                )}`
            )
            .join("\n\n")
        : "No prior turns in this conversation.";

    const prompt = `Answer this student's educational or career question in a clear, structured ChatGPT-style mentor format.

Student Context:
- Degree & Branch: ${profile.degree} in ${profile.branch} (${profile.educationLevel})
- Current Skills: ${profile.skills.join(", ") || "Beginner baseline"}
- Target Career Role: ${profile.targetRole}

Conversation History:
${historyTranscript}

Current Student Question:
${question}

Formatting & Content Requirements:
1. Return "answerMarkdown" using clean, scannable Markdown:
   - Use clear headings (## or ###) for sections.
   - Use concise bullet points or numbered steps.
   - Include concrete worked examples, formulas, or runnable code snippets inside fenced code blocks (\`\`\`language ... \`\`\`) whenever relevant.
   - Keep tone encouraging, accurate, and practical without promising job offers.
2. Return "suggestedTitle": a concise 3–7 word conversation title summarizing the topic.
3. Return "followUpQuestions": 2–3 helpful next questions the student could ask to deepen understanding.`;

    try {
      const result = await generateJsonWithRetry<{
        answerMarkdown: string;
        suggestedTitle: string;
        followUpQuestions: string[];
      }>({
        cacheKey,
        prompt,
        systemInstruction: BASE_CAREER_SYSTEM_INSTRUCTION,
        thinkingLevel: ThinkingLevel.LOW,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            answerMarkdown: { type: Type.STRING },
            suggestedTitle: { type: Type.STRING },
            followUpQuestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ["answerMarkdown", "suggestedTitle", "followUpQuestions"],
        },
      });

      res.json({
        answerMarkdown: result.answerMarkdown || "I could not generate an answer for that query.",
        suggestedTitle: (result.suggestedTitle || question.slice(0, 48)).slice(0, 120),
        followUpQuestions: Array.isArray(result.followUpQuestions)
          ? result.followUpQuestions.slice(0, 3)
          : [],
      });
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  const distPath = path.resolve(__dirname, "dist");
  const hasBuiltDist = fs.existsSync(path.join(distPath, "index.html"));
  const isDevMode =
    process.env.NODE_ENV === "development" ||
    (!hasBuiltDist && process.env.NODE_ENV !== "production");

  if (isDevMode) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(
      `CareerCompass AI server running at http://0.0.0.0:${PORT} (${isDevMode ? "dev" : "production"})`
    );
  });

  const shutdown = () => {
    server.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
