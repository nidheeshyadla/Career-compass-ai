export const MAX_GEMINI_ATTEMPTS = 3;

export interface ClassifiedGeminiError {
  httpStatus: number;
  code:
    | "CONFIG_ERROR"
    | "INVALID_KEY"
    | "DAILY_QUOTA_EXHAUSTED"
    | "RATE_LIMITED"
    | "MODEL_UNAVAILABLE"
    | "BAD_REQUEST"
    | "SERVER_ERROR";
  userMessage: string;
  retryAfterSeconds: number;
  retryable: boolean;
  isDailyQuota: boolean;
}

export class ApiConfigError extends Error {
  status = 503;
  constructor(message: string) {
    super(message);
    this.name = "ApiConfigError";
  }
}

function safeSerializeError(err: unknown): string {
  if (typeof err === "string") return err;
  if (err instanceof Error) {
    let extra = "";
    try {
      extra = JSON.stringify(err);
    } catch {
      extra = "";
    }
    return `${err.message} ${extra}`.trim();
  }
  try {
    return JSON.stringify(err);
  } catch {
    return String(err);
  }
}

function parseRetryDelaySeconds(text: string): number | null {
  const retryInMatch = text.match(/retry(?:\s+in|\s+after)?\s+(\d+(?:\.\d+)?)\s*s/i);
  if (retryInMatch) {
    const val = Math.ceil(Number(retryInMatch[1]));
    if (Number.isFinite(val) && val > 0) {
      return Math.min(180, Math.max(5, val));
    }
  }
  const delayJsonMatch = text.match(/"retryDelay"\s*:\s*"(\d+)s"/i);
  if (delayJsonMatch) {
    const val = Number(delayJsonMatch[1]);
    if (Number.isFinite(val) && val > 0) {
      return Math.min(180, Math.max(5, val));
    }
  }
  return null;
}

export function classifyGeminiError(err: unknown): ClassifiedGeminiError {
  if (err instanceof ApiConfigError) {
    return {
      httpStatus: 503,
      code: "CONFIG_ERROR",
      userMessage: err.message,
      retryAfterSeconds: 0,
      retryable: false,
      isDailyQuota: false,
    };
  }

  const statusCode =
    typeof err === "object" && err !== null && "status" in err
      ? Number((err as { status?: unknown }).status)
      : undefined;

  const diagnostic = safeSerializeError(err);
  const lower = diagnostic.toLowerCase();

  if (
    statusCode === 403 ||
    lower.includes("api_key_invalid") ||
    lower.includes("permission_denied") ||
    lower.includes("api key not valid")
  ) {
    return {
      httpStatus: 403,
      code: "INVALID_KEY",
      userMessage:
        "Gemini API key appears invalid or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.",
      retryAfterSeconds: 0,
      retryable: false,
      isDailyQuota: false,
    };
  }

  if (statusCode === 404 || lower.includes("not_found")) {
    return {
      httpStatus: 404,
      code: "MODEL_UNAVAILABLE",
      userMessage:
        "Requested AI model was unavailable. Please try again later or use the Trusted Opportunity Portals below.",
      retryAfterSeconds: 0,
      retryable: false,
      isDailyQuota: false,
    };
  }

  const isDailyQuota =
    lower.includes("perday") ||
    lower.includes("per_day") ||
    lower.includes("requestsperday") ||
    lower.includes("generate_requests_per_day") ||
    lower.includes("daily quota") ||
    lower.includes("limit: 0");

  const isRateLimit =
    statusCode === 429 ||
    lower.includes("resource_exhausted") ||
    lower.includes("429") ||
    lower.includes("rate limit") ||
    lower.includes("too many requests") ||
    lower.includes("quota");

  if (isDailyQuota) {
    const retryAfter = parseRetryDelaySeconds(diagnostic) ?? 120;
    return {
      httpStatus: 429,
      code: "DAILY_QUOTA_EXHAUSTED",
      userMessage:
        "The AI service daily quota has been reached. Automatic retries have been paused to avoid repeated failures—please wait before retrying or use the Trusted Opportunity Portals below.",
      retryAfterSeconds: Math.max(60, retryAfter),
      retryable: false,
      isDailyQuota: true,
    };
  }

  if (isRateLimit) {
    const retryAfter = parseRetryDelaySeconds(diagnostic) ?? 15;
    return {
      httpStatus: 429,
      code: "RATE_LIMITED",
      userMessage:
        "The AI service is temporarily busy or its rate limit has been reached. Please wait a few moments before retrying or use the Trusted Opportunity Portals below.",
      retryAfterSeconds: retryAfter,
      retryable: true,
      isDailyQuota: false,
    };
  }

  if (statusCode === 400) {
    return {
      httpStatus: 400,
      code: "BAD_REQUEST",
      userMessage: "The AI request could not be processed with the provided inputs.",
      retryAfterSeconds: 0,
      retryable: false,
      isDailyQuota: false,
    };
  }

  return {
    httpStatus: statusCode === 503 ? 503 : 500,
    code: "SERVER_ERROR",
    userMessage:
      "The AI service is temporarily unavailable. Please try again shortly or use the Trusted Opportunity Portals below.",
    retryAfterSeconds: 10,
    retryable: true,
    isDailyQuota: false,
  };
}

function hashFingerprint(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}

export class DailyQuotaGuard {
  private blockedUntil = 0;
  private keyHash = "";

  private syncKey(apiKey: string) {
    const nextHash = hashFingerprint(apiKey);
    if (this.keyHash !== nextHash) {
      this.keyHash = nextHash;
      this.blockedUntil = 0;
    }
  }

  getRemainingSeconds(apiKey: string, now = Date.now()): number {
    this.syncKey(apiKey);
    if (this.blockedUntil <= now) return 0;
    return Math.ceil((this.blockedUntil - now) / 1000);
  }

  markExhausted(apiKey: string, durationSeconds: number, now = Date.now()): void {
    this.syncKey(apiKey);
    const clampedMs = Math.max(60_000, Math.min(600_000, durationSeconds * 1000));
    this.blockedUntil = now + clampedMs;
  }

  reset(): void {
    this.blockedUntil = 0;
  }
}

export async function executeWithBackoff<T>(
  operation: (attempt: number) => Promise<T>,
  options?: {
    maxAttempts?: number;
    baseDelayMs?: number;
    sleep?: (ms: number) => Promise<void>;
  }
): Promise<T> {
  const maxAttempts = Math.min(MAX_GEMINI_ATTEMPTS, Math.max(1, options?.maxAttempts ?? 3));
  const baseDelayMs = options?.baseDelayMs ?? 900;
  const sleep = options?.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));

  let lastError: unknown;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      return await operation(attempt);
    } catch (err) {
      lastError = err;
      const classified = classifyGeminiError(err);
      if (!classified.retryable || attempt === maxAttempts - 1) {
        throw err;
      }
      const delayMs = baseDelayMs * Math.pow(2, attempt);
      await sleep(delayMs);
    }
  }
  throw lastError;
}

export class ServerResponseCache<T> {
  private store = new Map<string, { value: T; expiresAt: number }>();
  private readonly ttlMs: number;
  private readonly maxEntries: number;

  constructor(ttlMs = 15 * 60 * 1000, maxEntries = 100) {
    this.ttlMs = ttlMs;
    this.maxEntries = maxEntries;
  }

  get(key: string, now = Date.now()): T | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= now) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  set(key: string, value: T, now = Date.now()): void {
    if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey) {
        this.store.delete(oldestKey);
      }
    }
    this.store.set(key, { value, expiresAt: now + this.ttlMs });
  }
}

export const DESIGNATED_ADMIN_EMAIL = "nidheeshyadla@gmail.com";

export interface DecodedRoleClaimInput {
  uid: string;
  email?: string | null;
  email_verified?: boolean;
  role?: unknown;
  admin?: unknown;
}

export interface EvaluatedUserRole {
  uid: string;
  email: string;
  emailVerified: boolean;
  role: "admin" | "student";
  isAdmin: boolean;
  reason: "custom_claim" | "designated_admin_account" | "standard_student_account";
  permissions: {
    canBrowsePublishedPdfs: boolean;
    canPreviewAndDownload: boolean;
    canSaveMaterials: boolean;
    canRequestPdf: boolean;
    canAccessAdminDashboard: boolean;
    canUploadPdf: boolean;
    canEditPdf: boolean;
    canPublishPdf: boolean;
    canDeletePdf: boolean;
    canManageBranches: boolean;
    canManageSubjects: boolean;
    canManageSemesters: boolean;
    canManageRequests: boolean;
  };
}

export function buildRolePermissions(isAdmin: boolean): EvaluatedUserRole["permissions"] {
  return {
    canBrowsePublishedPdfs: true,
    canPreviewAndDownload: true,
    canSaveMaterials: true,
    canRequestPdf: true,
    canAccessAdminDashboard: isAdmin,
    canUploadPdf: isAdmin,
    canEditPdf: isAdmin,
    canPublishPdf: isAdmin,
    canDeletePdf: isAdmin,
    canManageBranches: isAdmin,
    canManageSubjects: isAdmin,
    canManageSemesters: isAdmin,
    canManageRequests: isAdmin,
  };
}

export function evaluateRoleFromDecodedToken(decoded: DecodedRoleClaimInput): EvaluatedUserRole {
  const email = (decoded.email || "").trim().toLowerCase();
  const emailVerified = decoded.email_verified === true;
  const hasAdminClaim = decoded.role === "admin" || decoded.admin === true;

  let isAdmin = false;
  let reason: EvaluatedUserRole["reason"] = "standard_student_account";

  // Custom claims or designated admin email ALWAYS require verified email identity
  // and cannot be granted from public registration or user profile fields.
  if (hasAdminClaim && emailVerified) {
    isAdmin = true;
    reason = "custom_claim";
  } else if (email && email === DESIGNATED_ADMIN_EMAIL && emailVerified) {
    isAdmin = true;
    reason = "designated_admin_account";
  }

  return {
    uid: decoded.uid,
    email,
    emailVerified,
    role: isAdmin ? "admin" : "student",
    isAdmin,
    reason,
    permissions: buildRolePermissions(isAdmin),
  };
}

