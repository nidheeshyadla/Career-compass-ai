import { useCallback, useEffect, useRef, useState } from "react";
import {
  activateSavedRoadmap,
  createNotification,
  createPdfBranch,
  createPdfSemester,
  createPdfSubject,
  deleteConversation,
  deleteCoursePdf,
  deleteNotification,
  deletePdfBranch,
  deletePdfRequest,
  deletePdfSemester,
  deletePdfSubject,
  deleteProject,
  deleteSavedRoadmap,
  ensureUserWorkspaceDoc,
  listActivities,
  listConversations,
  listCoursePdfs,
  listNotifications,
  listPdfBranches,
  listPdfRequests,
  listPdfSemesters,
  listPdfSubjects,
  listProjects,
  listSavedRoadmaps,
  markAllNotificationsRead,
  markNotificationRead,
  recordActivity,
  renameConversation,
  resolveUserPdfRole,
  saveConversation,
  saveProject,
  saveRoadmapSnapshot,
  submitPdfRequest,
  syncUserRootWorkspace,
  syncWorkspaceProgressDoc,
  updateCoursePdfDetails,
  updateCoursePdfPublishState,
  updatePdfBranch,
  updatePdfRequestStatus,
  updatePdfSemester,
  updatePdfSubject,
  updateSavedRoadmapDays,
  uploadAndPublishCoursePdf,
} from "../services/firestoreWorkspace";
import type {
  ActivityEventType,
  AiChatMessage,
  AiConversation,
  AppNotification,
  ApplicationRecord,
  ApplicationStatus,
  CareerProfile,
  CareerRoadmap,
  CoursePdfMaterialType,
  CoursePdfRequest,
  CoursePdfResource,
  CustomLearningCategory,
  DayWorkflowProgress,
  FocusTask,
  NavPage,
  NotificationType,
  PdfBranchRecord,
  PdfRequestStatus,
  PdfSemesterRecord,
  PdfSubjectRecord,
  ProjectStatus,
  RoadmapDayTask,
  SavedRoadmapRecord,
  SkillGapAnalysis,
  StudentProject,
  TestAttemptRecord,
  UserPdfRoleInfo,
  VideoTopicLesson,
  WorkspaceActivity,
} from "../types";

export const DEFAULT_PROFILE: CareerProfile = {
  displayName: "Student",
  educationLevel: "2nd Year Undergraduate",
  degree: "B.Tech",
  branch: "Computer Science Engineering (CSE)",
  specialization: "Artificial Intelligence and Machine Learning",
  graduationYear: "2028",
  skills: ["HTML", "CSS", "JavaScript", "React", "Git", "Python"],
  interests: ["AI & Machine Learning", "Full-Stack Web", "Frontend Engineering"],
  targetRole: "Junior Full-Stack Developer",
  workType: "Remote",
  preferredLocation: "Bengaluru / Remote",
  weeklyHours: 28,
};

export const DEFAULT_FOCUS_TASKS: FocusTask[] = [
  {
    id: "task-1",
    title: "Complete Career Profile and verify target job role",
    category: "Application",
    estimatedMinutes: 15,
    completed: true,
    source: "custom",
  },
  {
    id: "task-2",
    title: "Run AI Skill Gap Analyzer against target role",
    category: "Skill",
    estimatedMinutes: 20,
    completed: false,
    source: "custom",
  },
  {
    id: "task-3",
    title: "Build 1 small TypeScript + REST API integration exercise",
    category: "Project",
    estimatedMinutes: 45,
    completed: false,
    source: "custom",
  },
  {
    id: "task-4",
    title: "Bookmark 2 relevant internships or official learning programs",
    category: "Application",
    estimatedMinutes: 20,
    completed: false,
    source: "custom",
  },
];

export function createEmptyDayWorkflow(day: number): DayWorkflowProgress {
  return {
    day,
    step1OpenedRoadmap: false,
    step2ReadObjectives: false,
    step3WatchedVideo: false,
    step4ReviewedConcepts: false,
    step5CompletedExercise: false,
    step6TookTest: false,
    step7ViewedResults: false,
    step8MarkedCompleted: false,
    updatedAt: new Date().toISOString(),
  };
}

export interface LearningPerformanceSummary {
  totalLessonsCompleted: number;
  practiceTestsAttempted: number;
  averageTestScore: number;
  topicsMastered: Array<{ topic: string; percentage: number; lastTestedAt: string }>;
  topicsNeedingRevision: Array<{
    topic: string;
    percentage: number;
    lastTestedAt: string;
    attemptId: string;
  }>;
  roadmapCompletionPct: number;
  weeklyLearningProgress: Array<{
    weekNumber: number;
    daysDone: number;
    totalDays: number;
    testsAttempted: number;
    averageScore: number | null;
  }>;
}

export function computeLearningPerformanceSummary(params: {
  completedLessons: string[];
  testHistory: TestAttemptRecord[];
  completedDays: number[];
  totalRoadmapDays?: number;
}): LearningPerformanceSummary {
  const { completedLessons, testHistory, completedDays, totalRoadmapDays = 30 } = params;
  const totalLessonsCompleted = completedLessons.length;
  const practiceTestsAttempted = testHistory.length;

  const averageTestScore =
    practiceTestsAttempted > 0
      ? Math.round(
          testHistory.reduce((sum, item) => sum + item.percentage, 0) / practiceTestsAttempted
        )
      : 0;

  const latestByTopic = new Map<string, TestAttemptRecord>();
  for (const attempt of testHistory) {
    const key = attempt.topic.trim().toLowerCase();
    if (!key) continue;
    const prev = latestByTopic.get(key);
    if (!prev || new Date(attempt.completedAt).getTime() >= new Date(prev.completedAt).getTime()) {
      latestByTopic.set(key, attempt);
    }
  }

  const topicsMastered: LearningPerformanceSummary["topicsMastered"] = [];
  const topicsNeedingRevision: LearningPerformanceSummary["topicsNeedingRevision"] = [];

  for (const latest of latestByTopic.values()) {
    if (latest.percentage >= 70) {
      topicsMastered.push({
        topic: latest.topic,
        percentage: latest.percentage,
        lastTestedAt: latest.completedAt,
      });
    } else {
      topicsNeedingRevision.push({
        topic: latest.topic,
        percentage: latest.percentage,
        lastTestedAt: latest.completedAt,
        attemptId: latest.id,
      });
    }
  }

  topicsMastered.sort((a, b) => b.percentage - a.percentage);
  topicsNeedingRevision.sort((a, b) => a.percentage - b.percentage);

  const roadmapCompletionPct = Math.min(
    100,
    Math.round((completedDays.length / Math.max(1, totalRoadmapDays)) * 100)
  );

  const weekRanges = [
    { weekNumber: 1, minDay: 1, maxDay: 7 },
    { weekNumber: 2, minDay: 8, maxDay: 14 },
    { weekNumber: 3, minDay: 15, maxDay: 21 },
    { weekNumber: 4, minDay: 22, maxDay: 30 },
  ];

  const weeklyLearningProgress = weekRanges.map((wr) => {
    const daysTotal = wr.maxDay - wr.minDay + 1;
    const daysDone = completedDays.filter((d) => d >= wr.minDay && d <= wr.maxDay).length;
    const weekTests = testHistory.filter(
      (t) =>
        t.weekNumber === wr.weekNumber ||
        (typeof t.roadmapDay === "number" && t.roadmapDay >= wr.minDay && t.roadmapDay <= wr.maxDay)
    );
    const avg =
      weekTests.length > 0
        ? Math.round(weekTests.reduce((s, x) => s + x.percentage, 0) / weekTests.length)
        : null;
    return {
      weekNumber: wr.weekNumber,
      daysDone,
      totalDays: daysTotal,
      testsAttempted: weekTests.length,
      averageScore: avg,
    };
  });

  return {
    totalLessonsCompleted,
    practiceTestsAttempted,
    averageTestScore,
    topicsMastered,
    topicsNeedingRevision,
    roadmapCompletionPct,
    weeklyLearningProgress,
  };
}

function normalizeProfile(raw: CareerProfile, fallbackName = "Student"): CareerProfile {
  return {
    ...DEFAULT_PROFILE,
    displayName: fallbackName,
    ...(raw && typeof raw === "object" ? raw : {}),
    specialization:
      typeof raw?.specialization === "string"
        ? raw.specialization
        : DEFAULT_PROFILE.specialization,
    skills: Array.isArray(raw?.skills)
      ? raw.skills.filter((s) => typeof s === "string")
      : DEFAULT_PROFILE.skills,
    interests: Array.isArray(raw?.interests)
      ? raw.interests.filter((s) => typeof s === "string")
      : DEFAULT_PROFILE.interests,
    weeklyHours:
      typeof raw?.weeklyHours === "number" && Number.isFinite(raw.weeklyHours)
        ? raw.weeklyHours
        : DEFAULT_PROFILE.weeklyHours,
  };
}

function normalizeSkillGap(raw: SkillGapAnalysis | null): SkillGapAnalysis | null {
  if (!raw || typeof raw !== "object") return null;
  return {
    ...raw,
    targetRole: typeof raw.targetRole === "string" ? raw.targetRole : "",
    branchUsed: typeof raw.branchUsed === "string" ? raw.branchUsed : undefined,
    readinessSummary: typeof raw.readinessSummary === "string" ? raw.readinessSummary : "",
    matchedSkills: Array.isArray(raw.matchedSkills) ? raw.matchedSkills : [],
    missingSkills: Array.isArray(raw.missingSkills)
      ? raw.missingSkills.map((item) => ({
          ...item,
          learningActivities: Array.isArray(item?.learningActivities)
            ? item.learningActivities
            : [],
          resources: Array.isArray(item?.resources) ? item.resources : [],
        }))
      : [],
    recommendedSkills: Array.isArray(raw.recommendedSkills) ? raw.recommendedSkills : [],
    readinessSuggestions: Array.isArray(raw.readinessSuggestions) ? raw.readinessSuggestions : [],
    nextSteps: Array.isArray(raw.nextSteps) ? raw.nextSteps : [],
    relevantCategories: Array.isArray(raw.relevantCategories) ? raw.relevantCategories : [],
    recommendedPortals: Array.isArray(raw.recommendedPortals) ? raw.recommendedPortals : [],
    projectIdeas: Array.isArray(raw.projectIdeas)
      ? raw.projectIdeas.map((p) => ({
          ...p,
          skillsPracticed: Array.isArray(p?.skillsPracticed) ? p.skillsPracticed : [],
        }))
      : [],
    disclaimer:
      typeof raw.disclaimer === "string"
        ? raw.disclaimer
        : "Recommendations support career preparation and do not guarantee hiring outcomes.",
    generatedAt: typeof raw.generatedAt === "string" ? raw.generatedAt : new Date().toISOString(),
  };
}

function normalizeRoadmap(raw: CareerRoadmap | null): CareerRoadmap | null {
  if (!raw || typeof raw !== "object") return null;
  return {
    ...raw,
    title: typeof raw.title === "string" ? raw.title : "30-Day Career Roadmap",
    targetRole: typeof raw.targetRole === "string" ? raw.targetRole : "",
    overview: typeof raw.overview === "string" ? raw.overview : "",
    weeks: Array.isArray(raw.weeks)
      ? raw.weeks.map((w) => ({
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
    disclaimer:
      typeof raw.disclaimer === "string"
        ? raw.disclaimer
        : "Structured tasks support preparation and do not guarantee hiring outcomes.",
    generatedAt: typeof raw.generatedAt === "string" ? raw.generatedAt : new Date().toISOString(),
  };
}

export interface CareerStoreAuthUser {
  uid: string;
  fullName: string;
  email: string;
  emailVerified?: boolean;
}

export function useCareerStore(authUser: CareerStoreAuthUser | null) {
  const uid = authUser?.uid ?? null;
  const fallbackName = authUser?.fullName?.trim() || "Student";

  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const hydratedUidRef = useRef<string | null>(null);

  const [profile, setProfileState] = useState<CareerProfile>(() => ({
    ...DEFAULT_PROFILE,
    displayName: fallbackName,
  }));
  const [savedOpportunityIds, setSavedOpportunityIds] = useState<string[]>([]);
  const [savedMaterialIds, setSavedMaterialIds] = useState<string[]>([]);
  const [applications, setApplications] = useState<Record<string, ApplicationRecord>>({});
  const [skillGap, setSkillGapState] = useState<SkillGapAnalysis | null>(null);
  const [roadmap, setRoadmapState] = useState<CareerRoadmap | null>(null);
  const [activeRoadmapId, setActiveRoadmapId] = useState<string | null>(null);
  const [completedDays, setCompletedDays] = useState<number[]>([]);
  const [focusTasks, setFocusTasks] = useState<FocusTask[]>(DEFAULT_FOCUS_TASKS);
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const [testHistory, setTestHistory] = useState<TestAttemptRecord[]>([]);
  const [customLearningCategories, setCustomLearningCategories] = useState<
    CustomLearningCategory[]
  >([]);
  const [customTopicLinks, setCustomTopicLinks] = useState<Record<string, string>>({});
  const [dayWorkflows, setDayWorkflows] = useState<Record<number, DayWorkflowProgress>>({});

  // Personal Workspace collections (Firestore-backed per UID)
  const [conversations, setConversations] = useState<AiConversation[]>([]);
  const [projects, setProjects] = useState<StudentProject[]>([]);
  const [savedRoadmaps, setSavedRoadmaps] = useState<SavedRoadmapRecord[]>([]);
  const [activities, setActivities] = useState<WorkspaceActivity[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [coursePdfs, setCoursePdfs] = useState<CoursePdfResource[]>([]);
  const [pdfRequests, setPdfRequests] = useState<CoursePdfRequest[]>([]);
  const [pdfBranches, setPdfBranches] = useState<PdfBranchRecord[]>([]);
  const [pdfSubjects, setPdfSubjects] = useState<PdfSubjectRecord[]>([]);
  const [pdfSemesters, setPdfSemesters] = useState<PdfSemesterRecord[]>([]);
  const [pdfRoleInfo, setPdfRoleInfo] = useState<UserPdfRoleInfo>({
    role: "student",
    isAdmin: false,
    verifiedBy: "designated-account",
  });
  const isPdfAdmin = pdfRoleInfo.isAdmin;

  // Reset all user-scoped state immediately when signed out or switching accounts
  const resetLocalWorkspaceState = useCallback((nameForReset = "Student") => {
    setProfileState({ ...DEFAULT_PROFILE, displayName: nameForReset });
    setSavedOpportunityIds([]);
    setSavedMaterialIds([]);
    setApplications({});
    setSkillGapState(null);
    setRoadmapState(null);
    setActiveRoadmapId(null);
    setCompletedDays([]);
    setFocusTasks(DEFAULT_FOCUS_TASKS);
    setCompletedLessons([]);
    setTestHistory([]);
    setCustomLearningCategories([]);
    setCustomTopicLinks({});
    setDayWorkflows({});
    setConversations([]);
    setProjects([]);
    setSavedRoadmaps([]);
    setActivities([]);
    setNotifications([]);
    setCoursePdfs([]);
    setPdfRequests([]);
    setPdfBranches([]);
    setPdfSubjects([]);
    setPdfSemesters([]);
    setPdfRoleInfo({ role: "student", isAdmin: false, verifiedBy: "designated-account" });
  }, []);

  // Hydrate full per-user workspace from Firestore upon sign-in
  useEffect(() => {
    if (!uid || !authUser) {
      hydratedUidRef.current = null;
      resetLocalWorkspaceState("Student");
      setWorkspaceLoading(false);
      setWorkspaceError(null);
      return;
    }

    let cancelled = false;
    hydratedUidRef.current = null;
    setWorkspaceLoading(true);
    setWorkspaceError(null);

    (async () => {
      try {
        const resolvedRole = await resolveUserPdfRole({
          uid,
          email: authUser.email,
          emailVerified: authUser.emailVerified,
        }).catch(
          (): UserPdfRoleInfo => ({
            role: "student",
            isAdmin: false,
            verifiedBy: "designated-account",
          })
        );
        const adminFlag = resolvedRole.isAdmin;

        const [hydrated, convs, projs, rms, acts, notifs, pdfs, reqs, branches, subjects, semesters] =
          await Promise.all([
            ensureUserWorkspaceDoc({
              uid,
              fullName: authUser.fullName,
              email: authUser.email,
              defaultProfile: { ...DEFAULT_PROFILE, displayName: authUser.fullName || "Student" },
              defaultFocusTasks: DEFAULT_FOCUS_TASKS,
            }),
            listConversations(uid).catch(() => []),
            listProjects(uid).catch(() => []),
            listSavedRoadmaps(uid).catch(() => []),
            listActivities(uid).catch(() => []),
            listNotifications(uid).catch(() => []),
            listCoursePdfs(adminFlag).catch(() => []),
            listPdfRequests(uid, adminFlag).catch(() => []),
            listPdfBranches(adminFlag).catch(() => []),
            listPdfSubjects(adminFlag).catch(() => []),
            listPdfSemesters(adminFlag).catch(() => []),
          ]);

        if (cancelled) return;

        setPdfRoleInfo(resolvedRole);
        setProfileState(normalizeProfile(hydrated.careerProfile, hydrated.fullName));
        setSavedOpportunityIds(hydrated.savedOpportunityIds);
        setSavedMaterialIds(hydrated.savedMaterialIds);
        setCompletedLessons(hydrated.completedLessons);
        setCompletedDays(hydrated.completedDays);
        setFocusTasks(hydrated.focusTasks);
        setApplications(hydrated.applications);
        setSkillGapState(normalizeSkillGap(hydrated.skillGap));
        setTestHistory(hydrated.testHistory);
        setCustomLearningCategories(hydrated.customLearningCategories);
        setCustomTopicLinks(hydrated.customTopicLinks);
        setDayWorkflows(hydrated.dayWorkflows);
        setRoadmapState(normalizeRoadmap(hydrated.activeRoadmap));
        setActiveRoadmapId(hydrated.activeRoadmapId);
        setConversations(convs);
        setProjects(projs);
        setSavedRoadmaps(rms);
        setActivities(acts);
        setCoursePdfs(pdfs);
        setPdfRequests(reqs);
        setPdfBranches(branches);
        setPdfSubjects(subjects);
        setPdfSemesters(semesters);

        if (hydrated.isNewWorkspace && notifs.length === 0) {
          createNotification(uid, {
            category: "account",
            title: "Welcome to CareerCompass AI",
            message:
              "Your personal workspace is ready. Complete your Career Profile to tailor opportunities, skill-gap checks, and your 30-day roadmap.",
            targetPage: "profile",
          })
            .then((welcomeNotif) => {
              if (!cancelled) {
                setNotifications([welcomeNotif]);
              }
            })
            .catch(() => setNotifications(notifs));
        } else {
          setNotifications(notifs);
        }
        hydratedUidRef.current = uid;
      } catch (err) {
        if (!cancelled) {
          setWorkspaceError(
            err instanceof Error ? err.message : "Failed to load your personal workspace."
          );
        }
      } finally {
        if (!cancelled) {
          setWorkspaceLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [uid, authUser?.fullName, authUser?.email, authUser?.emailVerified, resetLocalWorkspaceState]);

  const logActivity = useCallback(
    async (type: ActivityEventType, title: string, detail: string) => {
      if (!uid || hydratedUidRef.current !== uid) return;
      const optimistic: WorkspaceActivity = {
        id: `act_${Date.now()}`,
        uid,
        type,
        title,
        detail,
        createdAtMs: Date.now(),
      };
      setActivities((prev) => [optimistic, ...prev].slice(0, 30));
      await recordActivity(uid, { type, title, detail });
    },
    [uid]
  );

  const pushRealNotification = useCallback(
    async (input: {
      category: NotificationType;
      title: string;
      message: string;
      targetPage?: NavPage;
    }) => {
      if (!uid) return null;
      try {
        const saved = await createNotification(uid, input);
        setNotifications((prev) => [saved, ...prev].slice(0, 50));
        return saved;
      } catch {
        return null;
      }
    },
    [uid]
  );

  // Sync user root workspace state cleanly on changes after hydration
  useEffect(() => {
    if (!uid || hydratedUidRef.current !== uid) return;
    const timer = window.setTimeout(() => {
      syncUserRootWorkspace(uid, {
        fullName: profile.displayName || fallbackName,
        careerProfile: profile,
        savedOpportunityIds,
        savedMaterialIds,
        completedLessons,
        completedDays,
        focusTasks,
      }).catch((err) => console.error("Root workspace sync failed:", err));
    }, 450);
    return () => window.clearTimeout(timer);
  }, [
    uid,
    fallbackName,
    profile,
    savedOpportunityIds,
    savedMaterialIds,
    completedLessons,
    completedDays,
    focusTasks,
  ]);

  // Sync extended learning progress state cleanly after hydration
  useEffect(() => {
    if (!uid || hydratedUidRef.current !== uid) return;
    const timer = window.setTimeout(() => {
      syncWorkspaceProgressDoc(uid, {
        applications,
        skillGap,
        testHistory,
        customLearningCategories,
        customTopicLinks,
        dayWorkflows,
      }).catch((err) => console.error("Progress workspace sync failed:", err));
    }, 500);
    return () => window.clearTimeout(timer);
  }, [
    uid,
    applications,
    skillGap,
    testHistory,
    customLearningCategories,
    customTopicLinks,
    dayWorkflows,
  ]);

  const setProfile = useCallback(
    (next: CareerProfile | ((prev: CareerProfile) => CareerProfile)) => {
      setProfileState((prev) => {
        const resolved = typeof next === "function" ? next(prev) : next;
        return normalizeProfile(resolved, fallbackName);
      });
      void logActivity("profile", "Updated Career Profile", "Saved branch, skills, and target role.");
    },
    [fallbackName, logActivity]
  );

  const setSkillGap = useCallback(
    (next: SkillGapAnalysis | null) => {
      const normalized = normalizeSkillGap(next);
      setSkillGapState(normalized);
      if (normalized) {
        void logActivity(
          "profile",
          `Skill Gap Analyzed: ${normalized.targetRole}`,
          `${normalized.missingSkills.length} priority gaps identified.`
        );
      }
    },
    [logActivity]
  );

  const toggleSaveOpportunity = useCallback(
    (id: string) => {
      setSavedOpportunityIds((prev) => {
        const exists = prev.includes(id);
        const next = exists ? prev.filter((item) => item !== id) : [...prev, id];
        if (!exists) {
          void logActivity("opportunity", "Bookmarked Opportunity", `Saved ${id} to your shortlist.`);
        }
        return next;
      });
    },
    [logActivity]
  );

  const upsertApplication = useCallback(
    (
      opportunityId: string,
      patch: { status?: ApplicationStatus; notes?: string; appliedDate?: string }
    ) => {
      setApplications((prev) => {
        const existing = prev[opportunityId];
        const nextRecord: ApplicationRecord = {
          opportunityId,
          status: patch.status ?? existing?.status ?? "Preparing",
          notes: patch.notes ?? existing?.notes ?? "",
          appliedDate: patch.appliedDate ?? existing?.appliedDate,
          updatedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          [opportunityId]: nextRecord,
        };
      });
    },
    []
  );

  const removeApplication = useCallback((opportunityId: string) => {
    setApplications((prev) => {
      const next = { ...prev };
      delete next[opportunityId];
      return next;
    });
  }, []);

  const addSkillToProfile = useCallback((skill: string) => {
    const clean = skill.trim();
    if (!clean) return;
    setProfileState((prev) => {
      if (prev.skills.some((s) => s.toLowerCase() === clean.toLowerCase())) {
        return prev;
      }
      return { ...prev, skills: [...prev.skills, clean] };
    });
  }, []);

  const updateDayWorkflowStep = useCallback(
    (day: number, patch: Partial<Omit<DayWorkflowProgress, "day" | "updatedAt">>) => {
      setDayWorkflows((prev) => {
        const current = prev[day] ?? createEmptyDayWorkflow(day);
        return {
          ...prev,
          [day]: {
            ...current,
            ...patch,
            day,
            updatedAt: new Date().toISOString(),
          },
        };
      });
    },
    []
  );

  const toggleRoadmapDay = useCallback(
    (day: number) => {
      setCompletedDays((prev) => {
        const exists = prev.includes(day);
        const nextCompleted = !exists;
        const nextList = exists ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b);

        setDayWorkflows((wfPrev) => {
          const current = wfPrev[day] ?? createEmptyDayWorkflow(day);
          return {
            ...wfPrev,
            [day]: {
              ...current,
              step8MarkedCompleted: nextCompleted,
              updatedAt: new Date().toISOString(),
            },
          };
        });

        if (uid && activeRoadmapId) {
          setSavedRoadmaps((rmPrev) =>
            rmPrev.map((r) =>
              r.id === activeRoadmapId ? { ...r, completedDays: nextList, updatedAtMs: Date.now() } : r
            )
          );
          updateSavedRoadmapDays(uid, activeRoadmapId, nextList).catch(() => undefined);
        }

        if (nextCompleted) {
          void logActivity("roadmap", `Completed Roadmap Day ${day}`, "Marked daily tasks complete.");
        }
        return nextList;
      });
    },
    [uid, activeRoadmapId, logActivity]
  );

  const saveNewRoadmap = useCallback(
    (nextRoadmap: CareerRoadmap) => {
      const normalized = normalizeRoadmap(nextRoadmap);
      setRoadmapState(normalized);
      setCompletedDays([]);
      setDayWorkflows({});

      if (uid && normalized) {
        saveRoadmapSnapshot({
          uid,
          roadmap: normalized,
          branch: profile.branch,
          completedDays: [],
        })
          .then((savedRec) => {
            setActiveRoadmapId(savedRec.id);
            setSavedRoadmaps((prev) => [
              savedRec,
              ...prev.map((r) => ({ ...r, isActive: false })),
            ]);
            void logActivity(
              "roadmap",
              `Saved Roadmap: ${normalized.targetRole}`,
              `4 hrs/day · 30-day plan synced to My Saved Roadmaps.`
            );
            void pushRealNotification({
              category: "roadmap_update",
              title: "Saved Roadmap Updated",
              message: `Your 30-day (4 hrs/day) roadmap for ${normalized.targetRole} has been saved and set active.`,
              targetPage: "roadmap",
            });
          })
          .catch((err) => console.error("Failed to save roadmap snapshot:", err));
      }
    },
    [uid, profile.branch, logActivity, pushRealNotification]
  );

  const activateRoadmapRecord = useCallback(
    async (roadmapId: string) => {
      if (!uid) return;
      const target = savedRoadmaps.find((r) => r.id === roadmapId);
      if (!target) return;
      setRoadmapState(normalizeRoadmap(target.roadmapData));
      setCompletedDays(target.completedDays);
      setActiveRoadmapId(target.id);
      setSavedRoadmaps((prev) =>
        prev.map((r) => ({ ...r, isActive: r.id === roadmapId }))
      );
      await activateSavedRoadmap(uid, roadmapId);
      void logActivity("roadmap", `Switched Active Roadmap`, target.title);
    },
    [uid, savedRoadmaps, logActivity]
  );

  const deleteRoadmapRecord = useCallback(
    async (roadmapId: string) => {
      if (!uid) return;
      setSavedRoadmaps((prev) => prev.filter((r) => r.id !== roadmapId));
      if (activeRoadmapId === roadmapId) {
        setActiveRoadmapId(null);
      }
      await deleteSavedRoadmap(uid, roadmapId);
    },
    [uid, activeRoadmapId]
  );

  const addFocusTask = useCallback((task: Omit<FocusTask, "id" | "completed">) => {
    const next: FocusTask = {
      ...task,
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      completed: false,
    };
    setFocusTasks((prev) => [next, ...prev]);
  }, []);

  const importRoadmapDayToFocus = useCallback((dayTask: RoadmapDayTask) => {
    setFocusTasks((prev) => {
      const exists = prev.some((t) => t.source === "roadmap" && t.roadmapDay === dayTask.day);
      if (exists) return prev;
      const newTask: FocusTask = {
        id: `roadmap-day-${dayTask.day}-${Date.now()}`,
        title: `Day ${dayTask.day}: ${dayTask.title}`,
        category: "Skill",
        estimatedMinutes: dayTask.estimatedMinutes || 240,
        completed: false,
        source: "roadmap",
        roadmapDay: dayTask.day,
      };
      return [newTask, ...prev];
    });
  }, []);

  const toggleFocusTask = useCallback((id: string) => {
    setFocusTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  }, []);

  const removeFocusTask = useCallback((id: string) => {
    setFocusTasks((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const resetProfileToSample = useCallback(() => {
    setProfileState({ ...DEFAULT_PROFILE, displayName: fallbackName });
  }, [fallbackName]);

  const updateRoleAndSkills = useCallback((targetRole: string, skills: string[]) => {
    setProfileState((prev) => ({
      ...prev,
      targetRole: targetRole.trim() || prev.targetRole,
      skills,
    }));
  }, []);

  const toggleLessonCompleted = useCallback(
    (lessonId: string) => {
      setCompletedLessons((prev) => {
        const exists = prev.includes(lessonId);
        const next = exists ? prev.filter((id) => id !== lessonId) : [...prev, lessonId];
        if (!exists) {
          void logActivity("lesson", "Watched Video Lesson", `Marked lesson ${lessonId} watched.`);
        }
        return next;
      });
    },
    [logActivity]
  );

  const submitTestAttempt = useCallback(
    (attempt: TestAttemptRecord) => {
      setTestHistory((prev) => [attempt, ...prev].slice(0, 100));
      if (typeof attempt.roadmapDay === "number") {
        setDayWorkflows((wfPrev) => {
          const day = attempt.roadmapDay as number;
          const current = wfPrev[day] ?? createEmptyDayWorkflow(day);
          return {
            ...wfPrev,
            [day]: {
              ...current,
              step6TookTest: true,
              step7ViewedResults: true,
              updatedAt: new Date().toISOString(),
            },
          };
        });
      }
      void logActivity(
        "test",
        `Practice Test: ${attempt.topic}`,
        `Scored ${attempt.score}/${attempt.totalQuestions} (${attempt.percentage}%).`
      );
    },
    [logActivity]
  );

  const setCustomLinkForTopic = useCallback((topicId: string, youtubeUrl: string) => {
    const trimmed = youtubeUrl.trim();
    setCustomTopicLinks((prev) => {
      if (!trimmed) {
        const next = { ...prev };
        delete next[topicId];
        return next;
      }
      return { ...prev, [topicId]: trimmed };
    });
  }, []);

  const addCustomLearningCategory = useCallback((title: string) => {
    const clean = title.trim();
    if (!clean) return;
    const cat: CustomLearningCategory = {
      id: `custom-cat-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title: clean,
      topics: [],
    };
    setCustomLearningCategories((prev) => [...prev, cat]);
  }, []);

  const addCustomTopicToCategory = useCallback(
    (categoryId: string, topicTitle: string, youtubeUrl?: string) => {
      const cleanTitle = topicTitle.trim();
      if (!cleanTitle) return;
      const cleanUrl = youtubeUrl?.trim() || "";
      const newTopic: VideoTopicLesson = {
        id: `custom-topic-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        categoryId,
        topic: cleanTitle,
        summary: `Custom learning topic added for ${cleanTitle}.`,
        learningObjectives: [
          `Understand key concepts in ${cleanTitle}.`,
          `Complete hands-on practice and a self-test on ${cleanTitle}.`,
        ],
        importantConcepts: [`Foundations of ${cleanTitle}`, `Practical application`],
        practicalExercise: `Practice 1 small exercise or summary sheet on ${cleanTitle}.`,
        verifiedVideoUrl: cleanUrl || undefined,
        youtubeSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(
          `${cleanTitle} tutorial in telugu`
        )}`,
        hasVerifiedTeluguVideo: Boolean(cleanUrl),
        availabilityNote: cleanUrl
          ? "Custom YouTube lesson attached by student."
          : "No verified Telugu video link attached yet — search YouTube or attach a link.",
        isCustom: true,
      };
      setCustomLearningCategories((prev) =>
        prev.map((cat) =>
          cat.id === categoryId ? { ...cat, topics: [...cat.topics, newTopic] } : cat
        )
      );
    },
    []
  );

  const removeCustomCategory = useCallback((categoryId: string) => {
    setCustomLearningCategories((prev) => prev.filter((c) => c.id !== categoryId));
  }, []);

  // === Conversations (AI Query Solver) ===
  const saveAiConversation = useCallback(
    async (params: { conversationId?: string | null; title: string; messages: AiChatMessage[] }) => {
      if (!uid) return null;
      const saved = await saveConversation({
        uid,
        conversationId: params.conversationId,
        title: params.title,
        messages: params.messages,
      });
      setConversations((prev) => {
        const filtered = prev.filter((c) => c.id !== saved.id);
        return [saved, ...filtered].sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      });
      if (!params.conversationId) {
        void logActivity("query", `Started AI Query Chat`, saved.title);
      }
      return saved;
    },
    [uid, logActivity]
  );

  const renameAiConversation = useCallback(
    async (conversationId: string, newTitle: string) => {
      if (!uid) return;
      const clean = newTitle.trim().slice(0, 140);
      if (!clean) return;
      setConversations((prev) =>
        prev.map((c) =>
          c.id === conversationId ? { ...c, title: clean, updatedAtMs: Date.now() } : c
        )
      );
      await renameConversation(uid, conversationId, clean);
    },
    [uid]
  );

  const deleteAiConversation = useCallback(
    async (conversationId: string) => {
      if (!uid) return;
      setConversations((prev) => prev.filter((c) => c.id !== conversationId));
      await deleteConversation(uid, conversationId);
    },
    [uid]
  );

  // === Student Projects ===
  const upsertStudentProject = useCallback(
    async (input: {
      id?: string;
      title: string;
      description: string;
      techStack: string[];
      status: ProjectStatus;
      branch?: string;
      repoUrl?: string;
      demoUrl?: string;
    }) => {
      if (!uid) return null;
      const saved = await saveProject(uid, input);
      setProjects((prev) => {
        const filtered = prev.filter((p) => p.id !== saved.id);
        return [saved, ...filtered].sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      });
      void logActivity(
        "project",
        input.id ? `Updated Project: ${saved.title}` : `Created Project: ${saved.title}`,
        `Status: ${saved.status}`
      );
      return saved;
    },
    [uid, logActivity]
  );

  const deleteStudentProject = useCallback(
    async (projectId: string) => {
      if (!uid) return;
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
      await deleteProject(uid, projectId);
    },
    [uid]
  );

  // === Notifications ===
  const handleMarkNotificationRead = useCallback(
    async (notificationId: string) => {
      if (!uid) return;
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === notificationId ? { ...n, read: true, updatedAtMs: Date.now() } : n
        )
      );
      await markNotificationRead(uid, notificationId, true);
    },
    [uid]
  );

  const handleMarkAllNotificationsRead = useCallback(async () => {
    if (!uid) return;
    const unreadIds = notifications.filter((n) => !n.read).map((n) => n.id);
    if (unreadIds.length === 0) return;
    setNotifications((prev) =>
      prev.map((n) => ({ ...n, read: true, updatedAtMs: Date.now() }))
    );
    await markAllNotificationsRead(uid, unreadIds);
  }, [uid, notifications]);

  const handleDeleteNotification = useCallback(
    async (notificationId: string) => {
      if (!uid) return;
      setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
      await deleteNotification(uid, notificationId);
    },
    [uid]
  );

  const scheduleStudyReminder = useCallback(
    async (topicTitle: string, targetPage: NavPage = "roadmap") => {
      await pushRealNotification({
        category: "learning_reminder",
        title: "Study Reminder Added",
        message: `Scheduled study focus for: ${topicTitle}. Keep up your 4 hrs/day preparation.`,
        targetPage,
      });
    },
    [pushRealNotification]
  );

  // === Course PDF Library & Requests ===
  const toggleSaveMaterial = useCallback(
    (pdfId: string) => {
      setSavedMaterialIds((prev) => {
        const next = prev.includes(pdfId)
          ? prev.filter((id) => id !== pdfId)
          : [...prev, pdfId];
        if (uid && hydratedUidRef.current === uid) {
          void syncUserRootWorkspace(uid, { savedMaterialIds: next }).catch((err) =>
            console.error("Failed to save material bookmark:", err)
          );
        }
        return next;
      });
    },
    [uid]
  );

  const notifyStudentPdfPublished = useCallback(
    async (targetUid: string, pdf: CoursePdfResource) => {
      if (!targetUid) return;
      try {
        const createdNotif = await createNotification(targetUid, {
          category: "pdf_available",
          title: "Requested Course PDF Available",
          message: `"${pdf.title}" (${pdf.subject} · ${pdf.semester}) is now published and ready to preview or download.`,
          targetPage: "pdf-library",
        });
        if (targetUid === uid) {
          setNotifications((prev) => [createdNotif, ...prev].slice(0, 50));
        }
      } catch {
        // Ignore cross-user notification write error if target user doc is absent
      }
    },
    [uid]
  );

  const addPdfBranch = useCallback(
    async (input: { name: string; shortLabel: string; description: string }) => {
      if (!uid || !isPdfAdmin) {
        throw new Error("Only authorized administrators can add engineering branches.");
      }
      const created = await createPdfBranch({
        uid,
        name: input.name,
        shortLabel: input.shortLabel,
        description: input.description,
      });
      setPdfBranches((prev) =>
        [...prev, created].sort((a, b) => a.name.localeCompare(b.name))
      );
      return created;
    },
    [uid, isPdfAdmin]
  );

  const editPdfBranch = useCallback(
    async (
      branchId: string,
      updates: { name?: string; shortLabel?: string; description?: string; isActive?: boolean }
    ) => {
      if (!uid || !isPdfAdmin) {
        throw new Error("Only authorized administrators can edit engineering branches.");
      }
      await updatePdfBranch(branchId, updates);
      setPdfBranches((prev) =>
        prev
          .map((b) =>
            b.id === branchId ? { ...b, ...updates, updatedAtMs: Date.now() } : b
          )
          .sort((a, b) => a.name.localeCompare(b.name))
      );
    },
    [uid, isPdfAdmin]
  );

  const removePdfBranch = useCallback(
    async (branchId: string) => {
      if (!uid || !isPdfAdmin) {
        throw new Error("Only authorized administrators can delete engineering branches.");
      }
      await deletePdfBranch(branchId);
      setPdfBranches((prev) => prev.filter((b) => b.id !== branchId));
    },
    [uid, isPdfAdmin]
  );

  const addPdfSubject = useCallback(
    async (input: {
      name: string;
      code?: string;
      branch: string;
      semester: string;
      regulation?: string;
    }) => {
      if (!uid || !isPdfAdmin) {
        throw new Error("Only authorized administrators can manage subjects.");
      }
      const created = await createPdfSubject({ uid, ...input });
      setPdfSubjects((prev) =>
        [...prev, created].sort((a, b) => a.name.localeCompare(b.name))
      );
      return created;
    },
    [uid, isPdfAdmin]
  );

  const editPdfSubject = useCallback(
    async (
      subjectId: string,
      updates: {
        name?: string;
        code?: string;
        branch?: string;
        semester?: string;
        regulation?: string;
        isActive?: boolean;
      }
    ) => {
      if (!uid || !isPdfAdmin) {
        throw new Error("Only authorized administrators can edit subjects.");
      }
      await updatePdfSubject(subjectId, updates);
      setPdfSubjects((prev) =>
        prev
          .map((s) =>
            s.id === subjectId ? { ...s, ...updates, updatedAtMs: Date.now() } : s
          )
          .sort((a, b) => a.name.localeCompare(b.name))
      );
    },
    [uid, isPdfAdmin]
  );

  const removePdfSubject = useCallback(
    async (subjectId: string) => {
      if (!uid || !isPdfAdmin) {
        throw new Error("Only authorized administrators can delete subjects.");
      }
      await deletePdfSubject(subjectId);
      setPdfSubjects((prev) => prev.filter((s) => s.id !== subjectId));
    },
    [uid, isPdfAdmin]
  );

  const addPdfSemester = useCallback(
    async (input: { name: string; academicYear: string; order: number }) => {
      if (!uid || !isPdfAdmin) {
        throw new Error("Only authorized administrators can manage semesters.");
      }
      const created = await createPdfSemester({ uid, ...input });
      setPdfSemesters((prev) => [...prev, created].sort((a, b) => a.order - b.order));
      return created;
    },
    [uid, isPdfAdmin]
  );

  const editPdfSemester = useCallback(
    async (
      semesterId: string,
      updates: { name?: string; academicYear?: string; order?: number; isActive?: boolean }
    ) => {
      if (!uid || !isPdfAdmin) {
        throw new Error("Only authorized administrators can edit semesters.");
      }
      await updatePdfSemester(semesterId, updates);
      setPdfSemesters((prev) =>
        prev
          .map((s) =>
            s.id === semesterId ? { ...s, ...updates, updatedAtMs: Date.now() } : s
          )
          .sort((a, b) => a.order - b.order)
      );
    },
    [uid, isPdfAdmin]
  );

  const removePdfSemester = useCallback(
    async (semesterId: string) => {
      if (!uid || !isPdfAdmin) {
        throw new Error("Only authorized administrators can delete semesters.");
      }
      await deletePdfSemester(semesterId);
      setPdfSemesters((prev) => prev.filter((s) => s.id !== semesterId));
    },
    [uid, isPdfAdmin]
  );

  const uploadCoursePdf = useCallback(
    async (params: {
      file: File;
      title: string;
      description: string;
      branch: string;
      subject: string;
      semester: string;
      academicYear: string;
      regulation?: string;
      moduleUnit: string;
      courseCategory: string;
      materialType: CoursePdfMaterialType;
      isAvailable?: boolean;
      fulfillRequestId?: string;
      onProgress?: (pct: number) => void;
    }) => {
      if (!uid || !isPdfAdmin) {
        throw new Error("Only authorized administrators can upload and publish Course PDFs.");
      }
      const created = await uploadAndPublishCoursePdf({
        uid,
        uploaderName: profile.displayName || fallbackName,
        file: params.file,
        title: params.title,
        description: params.description,
        branch: params.branch,
        subject: params.subject,
        semester: params.semester,
        academicYear: params.academicYear,
        regulation: params.regulation,
        moduleUnit: params.moduleUnit,
        courseCategory: params.courseCategory,
        materialType: params.materialType,
        isAvailable: params.isAvailable !== false,
        onProgress: params.onProgress,
      });
      setCoursePdfs((prev) => [created, ...prev]);

      if (params.fulfillRequestId && created.isAvailable) {
        const targetReq = pdfRequests.find((r) => r.id === params.fulfillRequestId);
        const targetUid = targetReq?.uid || uid;
        await updatePdfRequestStatus({
          requestUid: targetUid,
          requestId: params.fulfillRequestId,
          status: "Available",
          fulfilledPdfId: created.id,
          fulfilledPdfTitle: created.title,
        });
        setPdfRequests((prev) =>
          prev.map((req) =>
            req.id === params.fulfillRequestId
              ? {
                  ...req,
                  status: "Available",
                  fulfilledPdfId: created.id,
                  fulfilledPdfTitle: created.title,
                  updatedAtMs: Date.now(),
                }
              : req
          )
        );
        await notifyStudentPdfPublished(targetUid, created);
      }

      void logActivity(
        "lesson",
        `${created.isAvailable ? "Published" : "Saved Draft"} Course PDF: ${created.title}`,
        `${created.branch} · ${created.subject} (${created.semester})`
      );
      return created;
    },
    [uid, isPdfAdmin, profile.displayName, fallbackName, pdfRequests, notifyStudentPdfPublished, logActivity]
  );

  const editCoursePdf = useCallback(
    async (params: {
      pdf: CoursePdfResource;
      title: string;
      description: string;
      branch: string;
      subject: string;
      semester: string;
      academicYear: string;
      regulation?: string;
      moduleUnit: string;
      courseCategory: string;
      materialType: CoursePdfMaterialType;
      isAvailable: boolean;
      replacementFile?: File | null;
      onProgress?: (pct: number) => void;
    }) => {
      if (!uid || !isPdfAdmin) {
        throw new Error("Only authorized administrators can edit Course PDFs.");
      }
      const updated = await updateCoursePdfDetails({
        uid,
        ...params,
      });
      setCoursePdfs((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      void logActivity(
        "lesson",
        `Updated Course PDF: ${updated.title}`,
        `${updated.branch} · ${updated.subject} (${updated.semester})`
      );
      return updated;
    },
    [uid, isPdfAdmin, logActivity]
  );

  const toggleCoursePdfPublished = useCallback(
    async (pdf: CoursePdfResource, nextIsAvailable: boolean) => {
      if (!uid || !isPdfAdmin) {
        throw new Error("Only authorized administrators can publish or unpublish PDFs.");
      }
      await updateCoursePdfPublishState(pdf.id, nextIsAvailable);
      setCoursePdfs((prev) =>
        prev.map((item) =>
          item.id === pdf.id
            ? { ...item, isAvailable: nextIsAvailable, updatedAtMs: Date.now() }
            : item
        )
      );
      if (nextIsAvailable) {
        const matchingPending = pdfRequests.filter(
          (r) => r.fulfilledPdfId === pdf.id && r.status !== "Available"
        );
        for (const req of matchingPending) {
          await updatePdfRequestStatus({
            requestUid: req.uid,
            requestId: req.id,
            status: "Available",
            fulfilledPdfId: pdf.id,
            fulfilledPdfTitle: pdf.title,
          });
          await notifyStudentPdfPublished(req.uid, { ...pdf, isAvailable: true });
        }
      }
    },
    [uid, isPdfAdmin, pdfRequests, notifyStudentPdfPublished]
  );

  const removeCoursePdf = useCallback(
    async (pdf: CoursePdfResource) => {
      if (!uid || !isPdfAdmin) {
        throw new Error("Only authorized administrators can delete Course PDFs.");
      }
      await deleteCoursePdf(pdf.id, pdf.storagePath);
      setCoursePdfs((prev) => prev.filter((item) => item.id !== pdf.id));
      setSavedMaterialIds((prev) => prev.filter((id) => id !== pdf.id));
    },
    [uid, isPdfAdmin]
  );

  const requestCoursePdf = useCallback(
    async (input: {
      branch: string;
      regulation?: string;
      academicYear?: string;
      courseName: string;
      subjectName: string;
      semester: string;
      moduleUnit?: string;
      materialType: CoursePdfMaterialType;
      description: string;
    }) => {
      if (!uid) throw new Error("Sign in to request Course PDFs.");
      const studentName = profile.displayName || fallbackName;
      const created = await submitPdfRequest(uid, studentName, input);
      setPdfRequests((prev) => [created, ...prev]);
      void logActivity(
        "lesson",
        `Requested Course PDF: ${created.subjectName}`,
        `${created.branch} · ${created.semester} (${created.materialType})`
      );
      return created;
    },
    [uid, profile.displayName, fallbackName, logActivity]
  );

  const setCoursePdfRequestStatus = useCallback(
    async (
      requestId: string,
      status: PdfRequestStatus,
      options?: { adminNote?: string; fulfillWithPdf?: CoursePdfResource }
    ) => {
      if (!uid || !isPdfAdmin) return;
      const targetReq = pdfRequests.find((r) => r.id === requestId);
      const targetUid = targetReq?.uid || uid;
      const fulfilledPdf = options?.fulfillWithPdf;

      if (status === "Available" && fulfilledPdf && !fulfilledPdf.isAvailable) {
        throw new Error("Publish the linked PDF first before marking the student request Available.");
      }

      setPdfRequests((prev) =>
        prev.map((r) =>
          r.id === requestId
            ? {
                ...r,
                status,
                adminNote: options?.adminNote !== undefined ? options.adminNote : r.adminNote,
                fulfilledPdfId: fulfilledPdf ? fulfilledPdf.id : r.fulfilledPdfId,
                fulfilledPdfTitle: fulfilledPdf ? fulfilledPdf.title : r.fulfilledPdfTitle,
                updatedAtMs: Date.now(),
              }
            : r
        )
      );

      await updatePdfRequestStatus({
        requestUid: targetUid,
        requestId,
        status,
        adminNote: options?.adminNote,
        fulfilledPdfId: fulfilledPdf?.id,
        fulfilledPdfTitle: fulfilledPdf?.title,
      });

      if (status === "Available" && fulfilledPdf) {
        await notifyStudentPdfPublished(targetUid, fulfilledPdf);
      }
    },
    [uid, isPdfAdmin, pdfRequests, notifyStudentPdfPublished]
  );

  const removePdfRequest = useCallback(
    async (requestId: string) => {
      if (!uid) return;
      const targetReq = pdfRequests.find((r) => r.id === requestId);
      setPdfRequests((prev) => prev.filter((r) => r.id !== requestId));
      await deletePdfRequest(targetReq?.uid || uid, requestId);
    },
    [uid, pdfRequests]
  );

  return {
    workspaceLoading,
    workspaceError,
    profile,
    setProfile,
    updateRoleAndSkills,
    resetProfileToSample,
    savedOpportunityIds,
    toggleSaveOpportunity,
    savedMaterialIds,
    toggleSaveMaterial,
    applications,
    upsertApplication,
    removeApplication,
    addSkillToProfile,
    skillGap,
    setSkillGap,
    roadmap,
    saveNewRoadmap,
    completedDays,
    toggleRoadmapDay,
    focusTasks,
    addFocusTask,
    importRoadmapDayToFocus,
    toggleFocusTask,
    removeFocusTask,
    completedLessons,
    toggleLessonCompleted,
    testHistory,
    submitTestAttempt,
    customLearningCategories,
    addCustomLearningCategory,
    addCustomTopicToCategory,
    removeCustomCategory,
    customTopicLinks,
    setCustomLinkForTopic,
    dayWorkflows,
    updateDayWorkflowStep,
    // Personal Workspace collections
    conversations,
    saveAiConversation,
    renameAiConversation,
    deleteAiConversation,
    projects,
    upsertStudentProject,
    deleteStudentProject,
    savedRoadmaps,
    activateRoadmapRecord,
    deleteRoadmapRecord,
    activities,
    logActivity,
    // Notifications
    notifications,
    pushRealNotification,
    markNotificationRead: handleMarkNotificationRead,
    markAllNotificationsRead: handleMarkAllNotificationsRead,
    deleteUserNotification: handleDeleteNotification,
    scheduleStudyReminder,
    // Course PDF Library & Requests
    pdfRoleInfo,
    isPdfAdmin,
    pdfBranches,
    addPdfBranch,
    editPdfBranch,
    removePdfBranch,
    pdfSubjects,
    addPdfSubject,
    editPdfSubject,
    removePdfSubject,
    pdfSemesters,
    addPdfSemester,
    editPdfSemester,
    removePdfSemester,
    coursePdfs,
    pdfRequests,
    uploadCoursePdf,
    editCoursePdf,
    toggleCoursePdfPublished,
    removeCoursePdf,
    requestCoursePdf,
    setCoursePdfRequestStatus,
    removePdfRequest,
  };
}
