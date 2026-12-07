import type {
  CareerProfile,
  CareerRoadmap,
  ClarifyResponse,
  GuidanceResponse,
  Opportunity,
  PracticeTestSet,
  PracticeTestType,
  QuestionAnswer,
  SkillGapAnalysis,
  TestDifficulty,
} from "../types";

export type AiErrorCode =
  | "RATE_LIMITED"
  | "DAILY_QUOTA_EXHAUSTED"
  | "CONFIG_ERROR"
  | "INVALID_KEY"
  | "MODEL_UNAVAILABLE"
  | "REQUEST_IN_FLIGHT"
  | "NETWORK_ERROR"
  | "SERVER_ERROR";

export class AiServiceError extends Error {
  status: number;
  code: AiErrorCode;
  retryAfterSeconds: number;
  isRateLimit: boolean;
  isDailyQuota: boolean;

  constructor(params: {
    message: string;
    status: number;
    code: AiErrorCode;
    retryAfterSeconds?: number;
  }) {
    super(params.message);
    this.name = "AiServiceError";
    this.status = params.status;
    this.code = params.code;
    this.retryAfterSeconds = params.retryAfterSeconds ?? 0;
    this.isRateLimit =
      params.status === 429 ||
      params.code === "RATE_LIMITED" ||
      params.code === "DAILY_QUOTA_EXHAUSTED";
    this.isDailyQuota = params.code === "DAILY_QUOTA_EXHAUSTED";
  }
}

export function isSafeHttpUrl(rawUrl: string | undefined): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

const CACHE_STORAGE_KEY = "cc_ai_response_cache_v1";
const COOLDOWN_STORAGE_KEY = "cc_ai_cooldown_until_v1";
const CACHE_TTL_MS = 30 * 60 * 1000;
const MAX_CACHE_ENTRIES = 24;

interface CachedEntry {
  value: unknown;
  expiresAt: number;
}

const memoryCache = new Map<string, CachedEntry>();
const inFlightRequests = new Map<string, Promise<unknown>>();
let memoryCooldownUntil = 0;
let memoryCooldownCode: AiErrorCode = "RATE_LIMITED";

function readCacheStore(): Record<string, CachedEntry> {
  try {
    const raw = localStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, CachedEntry>;
  } catch {
    return {};
  }
}

function writeCacheStore(store: Record<string, CachedEntry>): void {
  try {
    localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}

function getCachedResult<T>(key: string): T | null {
  const now = Date.now();
  const mem = memoryCache.get(key);
  if (mem) {
    if (mem.expiresAt > now) {
      return mem.value as T;
    }
    memoryCache.delete(key);
  }
  if (typeof localStorage === "undefined") return null;
  const store = readCacheStore();
  const persisted = store[key];
  if (!persisted) return null;
  if (persisted.expiresAt <= now) {
    delete store[key];
    writeCacheStore(store);
    return null;
  }
  memoryCache.set(key, persisted);
  return persisted.value as T;
}

function setCachedResult(key: string, value: unknown): void {
  const entry: CachedEntry = {
    value,
    expiresAt: Date.now() + CACHE_TTL_MS,
  };
  memoryCache.set(key, entry);
  if (typeof localStorage === "undefined") return;
  const store = readCacheStore();
  const keys = Object.keys(store);
  if (keys.length >= MAX_CACHE_ENTRIES) {
    keys.sort((a, b) => store[a].expiresAt - store[b].expiresAt);
    delete store[keys[0]];
  }
  store[key] = entry;
  writeCacheStore(store);
}

export function clearAiClientStateForTesting(): void {
  memoryCache.clear();
  inFlightRequests.clear();
  memoryCooldownUntil = 0;
  memoryCooldownCode = "RATE_LIMITED";
  try {
    localStorage.removeItem(CACHE_STORAGE_KEY);
    localStorage.removeItem(COOLDOWN_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function getActiveAiCooldown(): { remainingSeconds: number; code: AiErrorCode } {
  let until = memoryCooldownUntil;
  let code = memoryCooldownCode;
  try {
    const raw = localStorage.getItem(COOLDOWN_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { until?: number; code?: AiErrorCode };
      if (parsed.until && parsed.until > until) {
        until = parsed.until;
        code = parsed.code ?? "RATE_LIMITED";
      }
    }
  } catch {
    // Ignore
  }
  const remaining = Math.ceil((until - Date.now()) / 1000);
  if (remaining <= 0) {
    return { remainingSeconds: 0, code: "RATE_LIMITED" };
  }
  return { remainingSeconds: remaining, code };
}

function setAiCooldown(seconds: number, code: AiErrorCode): void {
  if (seconds <= 0) return;
  const until = Date.now() + seconds * 1000;
  memoryCooldownUntil = until;
  memoryCooldownCode = code;
  try {
    localStorage.setItem(COOLDOWN_STORAGE_KEY, JSON.stringify({ until, code }));
  } catch {
    // Ignore
  }
}

async function postJsonWithProtection<T>(
  url: string,
  payload: unknown,
  cacheKey: string
): Promise<T> {
  // 1. Return valid cached result first without spending Gemini quota
  const cached = getCachedResult<T>(cacheKey);
  if (cached !== null) {
    return cached;
  }

  // 2. Enforce cooldown after HTTP 429 / daily quota exhaustion
  const cooldown = getActiveAiCooldown();
  if (cooldown.remainingSeconds > 0) {
    throw new AiServiceError({
      status: 429,
      code: cooldown.code,
      retryAfterSeconds: cooldown.remainingSeconds,
      message:
        cooldown.code === "DAILY_QUOTA_EXHAUSTED"
          ? `The AI service daily quota has been reached. Please wait ${cooldown.remainingSeconds}s before retrying or use the offline curated tools.`
          : `The AI service is temporarily busy or its quota has been reached. Please wait ${cooldown.remainingSeconds}s before retrying.`,
    });
  }

  // 3. Deduplicate simultaneous in-flight requests from repeated clicks
  const existingFlight = inFlightRequests.get(cacheKey);
  if (existingFlight) {
    return existingFlight as Promise<T>;
  }

  const requestPromise = (async () => {
    let res: Response;
    try {
      res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
    } catch {
      throw new AiServiceError({
        status: 0,
        code: "NETWORK_ERROR",
        retryAfterSeconds: 5,
        message:
          "Unable to reach the AI service right now. Check your connection and retry, or use offline learning tools.",
      });
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const code = (typeof data?.code === "string"
        ? data.code
        : res.status === 429
        ? "RATE_LIMITED"
        : res.status === 403
        ? "INVALID_KEY"
        : res.status === 404
        ? "MODEL_UNAVAILABLE"
        : res.status === 503
        ? "CONFIG_ERROR"
        : "SERVER_ERROR") as AiErrorCode;

      const retryHeader = Number(res.headers.get("Retry-After"));
      const retryAfterSeconds =
        typeof data?.retryAfterSeconds === "number" && data.retryAfterSeconds > 0
          ? data.retryAfterSeconds
          : Number.isFinite(retryHeader) && retryHeader > 0
          ? retryHeader
          : res.status === 429
          ? 15
          : 5;

      const message =
        typeof data?.error === "string"
          ? data.error
          : res.status === 429
          ? "The AI service is temporarily busy or its quota has been reached. Please wait a moment and try again."
          : `AI request failed with status ${res.status}.`;

      if (res.status === 429) {
        setAiCooldown(retryAfterSeconds, code);
      }

      throw new AiServiceError({
        message,
        status: res.status,
        code,
        retryAfterSeconds,
      });
    }

    setCachedResult(cacheKey, data);
    return data as T;
  })();

  inFlightRequests.set(cacheKey, requestPromise);
  try {
    return await requestPromise;
  } finally {
    inFlightRequests.delete(cacheKey);
  }
}

export async function fetchClarifyingQuestions(params: {
  mode: "skill-gap" | "roadmap" | "guidance";
  profile: CareerProfile;
  targetRoleOverride?: string;
  topic?: string;
}): Promise<ClarifyResponse> {
  const role = (params.targetRoleOverride ?? params.profile.targetRole).trim().toLowerCase();
  const key = `clarify:${params.mode}:${role}:${params.profile.skills
    .map((s) => s.toLowerCase())
    .sort()
    .join(",")}:${(params.topic ?? "").trim().toLowerCase()}`;
  return postJsonWithProtection<ClarifyResponse>("/api/ai/clarify", params, key);
}

export async function runSkillGapAnalysis(params: {
  profile: CareerProfile;
  targetRole: string;
  clarifications: QuestionAnswer[];
}): Promise<SkillGapAnalysis> {
  const key = `skill-gap:v2:${params.targetRole.trim().toLowerCase()}:${params.profile.branch
    .trim()
    .toLowerCase()}:${params.profile.skills
    .map((s) => s.toLowerCase())
    .sort()
    .join(",")}:${JSON.stringify(params.clarifications)}`;
  const res = await postJsonWithProtection<Omit<SkillGapAnalysis, "generatedAt">>(
    "/api/ai/skill-gap",
    params,
    key
  );
  return {
    ...res,
    matchedSkills: Array.isArray(res?.matchedSkills) ? res.matchedSkills : [],
    missingSkills: Array.isArray(res?.missingSkills)
      ? res.missingSkills.map((item) => ({
          ...item,
          learningActivities: Array.isArray(item?.learningActivities) ? item.learningActivities : [],
          resources: Array.isArray(item?.resources) ? item.resources : [],
        }))
      : [],
    recommendedSkills: Array.isArray(res?.recommendedSkills) ? res.recommendedSkills : [],
    readinessSuggestions: Array.isArray(res?.readinessSuggestions) ? res.readinessSuggestions : [],
    nextSteps: Array.isArray(res?.nextSteps) ? res.nextSteps : [],
    relevantCategories: Array.isArray(res?.relevantCategories) ? res.relevantCategories : [],
    recommendedPortals: Array.isArray(res?.recommendedPortals) ? res.recommendedPortals : [],
    projectIdeas: Array.isArray(res?.projectIdeas) ? res.projectIdeas : [],
    generatedAt: new Date().toISOString(),
  };
}

export async function generateCareerRoadmap(params: {
  profile: CareerProfile;
  targetRole: string;
  dailyMinutes?: number;
  missingSkills: string[];
  clarifications: QuestionAnswer[];
}): Promise<CareerRoadmap> {
  const key = `roadmap:v3:${params.targetRole.trim().toLowerCase()}:${params.profile.branch
    .trim()
    .toLowerCase()}:${params.profile.skills
    .map((s) => s.toLowerCase())
    .sort()
    .join(",")}:${params.missingSkills
    .map((s) => s.toLowerCase())
    .sort()
    .join(",")}:${params.dailyMinutes ?? 240}:${JSON.stringify(params.clarifications)}`;
  const res = await postJsonWithProtection<Omit<CareerRoadmap, "generatedAt">>(
    "/api/ai/roadmap",
    params,
    key
  );
  return {
    ...res,
    weeks: Array.isArray(res?.weeks)
      ? res.weeks.map((w) => ({
          ...w,
          focusSkills: Array.isArray(w?.focusSkills) ? w.focusSkills : [],
          days: Array.isArray(w?.days)
            ? w.days.map((d) => ({
                ...d,
                learningObjectives: Array.isArray(d?.learningObjectives)
                  ? d.learningObjectives
                  : undefined,
                importantConcepts: Array.isArray(d?.importantConcepts)
                  ? d.importantConcepts
                  : undefined,
                timeBreakdown: Array.isArray(d?.timeBreakdown) ? d.timeBreakdown : undefined,
              }))
            : [],
        }))
      : [],
    generatedAt: new Date().toISOString(),
  };
}

export async function generatePracticeTest(params: {
  branch: string;
  topic: string;
  testType: PracticeTestType;
  difficulty: TestDifficulty;
  roadmapDay?: number;
  weekNumber?: number;
}): Promise<PracticeTestSet> {
  const key = `practice-test:v1:${params.branch.trim().toLowerCase()}:${params.topic
    .trim()
    .toLowerCase()}:${params.testType}:${params.difficulty}:${params.roadmapDay ?? ""}:${
    params.weekNumber ?? ""
  }`;
  return postJsonWithProtection<PracticeTestSet>("/api/ai/practice-test", params, key);
}

export async function askCareerGuidance(params: {
  profile: CareerProfile;
  targetRole?: string;
  existingSkills?: string[];
  question: string;
  opportunity?: Opportunity;
  clarifications?: QuestionAnswer[];
}): Promise<GuidanceResponse> {
  const role = (params.targetRole ?? params.profile.targetRole).trim().toLowerCase();
  const skills = (params.existingSkills ?? params.profile.skills)
    .map((s) => s.toLowerCase())
    .sort()
    .join(",");
  const key = `guidance:${role}:${skills}:${params.question.trim().toLowerCase()}:${
    params.opportunity?.id ?? ""
  }:${JSON.stringify(params.clarifications ?? [])}`;

  return postJsonWithProtection<GuidanceResponse>(
    "/api/ai/guidance",
    {
      profile: params.profile,
      targetRole: params.targetRole,
      existingSkills: params.existingSkills,
      question: params.question,
      clarifications: params.clarifications ?? [],
      opportunityContext: params.opportunity
        ? {
            title: params.opportunity.title,
            organization: params.opportunity.organization ?? "Official Portal / Sample Role",
            requiredSkills: params.opportunity.requiredSkills ?? [],
            eligibility: params.opportunity.eligibility ?? "Per official portal criteria",
          }
        : undefined,
    },
    key
  );
}

export async function askAiQuerySolver(params: {
  profile: CareerProfile;
  question: string;
  history: Array<{ role: "user" | "assistant"; content: string }>;
}): Promise<{
  answerMarkdown: string;
  suggestedTitle: string;
  followUpQuestions: string[];
}> {
  const recentTail = params.history
    .slice(-6)
    .map((m) => `${m.role}:${m.content.slice(0, 120)}`)
    .join("|");
  const key = `query-solver:v1:${params.profile.branch
    .trim()
    .toLowerCase()}:${params.profile.targetRole
    .trim()
    .toLowerCase()}:${params.question.trim().toLowerCase()}:${recentTail}`;

  return postJsonWithProtection<{
    answerMarkdown: string;
    suggestedTitle: string;
    followUpQuestions: string[];
  }>(
    "/api/ai/query-solver",
    {
      profile: params.profile,
      question: params.question,
      history: params.history.slice(-16),
    },
    key
  );
}
