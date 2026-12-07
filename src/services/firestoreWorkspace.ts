import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import {
  deleteObject,
  getDownloadURL,
  ref as storageRef,
  uploadBytesResumable,
} from "firebase/storage";
import { auth, db, handleFirestoreError, OperationType, storage } from "../firebase";
import type {
  ActivityEventType,
  AiChatMessage,
  AiConversation,
  AppNotification,
  ApplicationRecord,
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
  SavedRoadmapRecord,
  SkillGapAnalysis,
  StudentProject,
  TestAttemptRecord,
  UserPdfRoleInfo,
  WorkspaceActivity,
} from "../types";

export interface HydratedUserWorkspace {
  fullName: string;
  email: string;
  careerProfile: CareerProfile;
  savedOpportunityIds: string[];
  savedMaterialIds: string[];
  completedLessons: string[];
  completedDays: number[];
  focusTasks: FocusTask[];
  applications: Record<string, ApplicationRecord>;
  skillGap: SkillGapAnalysis | null;
  testHistory: TestAttemptRecord[];
  customLearningCategories: CustomLearningCategory[];
  customTopicLinks: Record<string, string>;
  dayWorkflows: Record<number, DayWorkflowProgress>;
  activeRoadmap: CareerRoadmap | null;
  activeRoadmapId: string | null;
  isNewWorkspace?: boolean;
}

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (
    ts &&
    typeof ts === "object" &&
    "toMillis" in ts &&
    typeof (ts as { toMillis: unknown }).toMillis === "function"
  ) {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

export function makeSafeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, "_");
}

export function sanitizeCareerProfileForFirestore(
  profile: CareerProfile,
  fallbackName = "Student"
): CareerProfile {
  const cleanSpec =
    typeof profile.specialization === "string"
      ? profile.specialization.trim().slice(0, 120)
      : "Artificial Intelligence and Machine Learning";
  return {
    displayName: (profile.displayName || fallbackName).trim().slice(0, 100) || "Student",
    educationLevel: (profile.educationLevel || "2nd Year Undergraduate").trim().slice(0, 100),
    degree: (profile.degree || "B.Tech").trim().slice(0, 100),
    branch: (profile.branch || "Computer Science Engineering (CSE)").trim().slice(0, 120),
    specialization: cleanSpec,
    graduationYear: (profile.graduationYear || "2028").trim().slice(0, 24),
    skills: (Array.isArray(profile.skills) ? profile.skills : [])
      .map((s) => String(s).trim().slice(0, 60))
      .filter(Boolean)
      .slice(0, 40),
    interests: (Array.isArray(profile.interests) ? profile.interests : [])
      .map((s) => String(s).trim().slice(0, 80))
      .filter(Boolean)
      .slice(0, 25),
    targetRole: (profile.targetRole || "Software Engineer").trim().slice(0, 140) || "Software Engineer",
    workType: profile.workType || "Remote",
    preferredLocation: (profile.preferredLocation || "Flexible").trim().slice(0, 120),
    weeklyHours: Math.max(1, Math.min(80, Math.round(Number(profile.weeklyHours) || 28))),
  };
}

export async function ensureUserWorkspaceDoc(params: {
  uid: string;
  fullName: string;
  email: string;
  defaultProfile: CareerProfile;
  defaultFocusTasks: FocusTask[];
}): Promise<HydratedUserWorkspace> {
  const { uid, fullName, email, defaultProfile, defaultFocusTasks } = params;
  const userPath = `users/${uid}`;
  const progressPath = `users/${uid}/workspace/progress`;
  const userRef = doc(db, "users", uid);
  const progressRef = doc(db, "users", uid, "workspace", "progress");

  let userData: Record<string, unknown> | null = null;
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      userData = snap.data() as Record<string, unknown>;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  const resolvedName = (fullName || defaultProfile.displayName || "Student").trim().slice(0, 100);
  const resolvedEmail = (email || "student@careercompass.local").trim().slice(0, 180);

  let isNewWorkspace = false;
  if (!userData) {
    isNewWorkspace = true;
    const cleanProfile = sanitizeCareerProfileForFirestore(
      { ...defaultProfile, displayName: resolvedName },
      resolvedName
    );
    const initialUserDoc = {
      uid,
      fullName: resolvedName,
      email: resolvedEmail,
      careerProfile: cleanProfile,
      savedOpportunityIds: [] as string[],
      savedMaterialIds: [] as string[],
      completedLessons: [] as string[],
      completedDays: [] as number[],
      focusTasks: defaultFocusTasks.slice(0, 50),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(userRef, initialUserDoc);
      userData = {
        ...initialUserDoc,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
  }

  let progressData: Record<string, unknown> | null = null;
  try {
    const pSnap = await getDoc(progressRef);
    if (pSnap.exists()) {
      progressData = pSnap.data() as Record<string, unknown>;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, progressPath);
  }

  if (!progressData) {
    const initialProgress = {
      uid,
      applications: {},
      skillGap: null,
      testHistory: [],
      customLearningCategories: [],
      customTopicLinks: {},
      dayWorkflows: {},
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(progressRef, initialProgress);
      progressData = initialProgress;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, progressPath);
    }
  }

  // Load active roadmap if any
  let activeRoadmap: CareerRoadmap | null = null;
  let activeRoadmapId: string | null = null;
  try {
    const roadmaps = await listSavedRoadmaps(uid);
    const chosen = roadmaps.find((r) => r.isActive) ?? roadmaps[0] ?? null;
    if (chosen) {
      activeRoadmap = chosen.roadmapData;
      activeRoadmapId = chosen.id;
    }
  } catch {
    // Active roadmap stays null if none exists yet
  }

  return {
    fullName: typeof userData?.fullName === "string" ? userData.fullName : resolvedName,
    email: typeof userData?.email === "string" ? userData.email : resolvedEmail,
    careerProfile: sanitizeCareerProfileForFirestore(
      (userData?.careerProfile as CareerProfile) ?? defaultProfile,
      resolvedName
    ),
    savedOpportunityIds: Array.isArray(userData?.savedOpportunityIds)
      ? (userData.savedOpportunityIds as string[])
      : [],
    savedMaterialIds: Array.isArray(userData?.savedMaterialIds)
      ? (userData.savedMaterialIds as string[])
      : [],
    completedLessons: Array.isArray(userData?.completedLessons)
      ? (userData.completedLessons as string[])
      : [],
    completedDays: Array.isArray(userData?.completedDays)
      ? (userData.completedDays as number[])
      : [],
    focusTasks: Array.isArray(userData?.focusTasks)
      ? (userData.focusTasks as FocusTask[])
      : defaultFocusTasks,
    applications:
      progressData?.applications && typeof progressData.applications === "object"
        ? (progressData.applications as Record<string, ApplicationRecord>)
        : {},
    skillGap:
      progressData?.skillGap && typeof progressData.skillGap === "object"
        ? (progressData.skillGap as SkillGapAnalysis)
        : null,
    testHistory: Array.isArray(progressData?.testHistory)
      ? (progressData.testHistory as TestAttemptRecord[])
      : [],
    customLearningCategories: Array.isArray(progressData?.customLearningCategories)
      ? (progressData.customLearningCategories as CustomLearningCategory[])
      : [],
    customTopicLinks:
      progressData?.customTopicLinks && typeof progressData.customTopicLinks === "object"
        ? (progressData.customTopicLinks as Record<string, string>)
        : {},
    dayWorkflows:
      progressData?.dayWorkflows && typeof progressData.dayWorkflows === "object"
        ? (progressData.dayWorkflows as Record<number, DayWorkflowProgress>)
        : {},
    activeRoadmap,
    activeRoadmapId,
    isNewWorkspace,
  };
}

export async function syncUserRootWorkspace(
  uid: string,
  patch: {
    fullName?: string;
    email?: string;
    careerProfile?: CareerProfile;
    savedOpportunityIds?: string[];
    savedMaterialIds?: string[];
    completedLessons?: string[];
    completedDays?: number[];
    focusTasks?: FocusTask[];
  }
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, "users", uid);
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.fullName !== undefined) {
    payload.fullName = patch.fullName.trim().slice(0, 100) || "Student";
  }
  if (patch.email !== undefined) {
    payload.email = patch.email.trim().slice(0, 180);
  }
  if (patch.careerProfile !== undefined) {
    payload.careerProfile = sanitizeCareerProfileForFirestore(
      patch.careerProfile,
      patch.fullName ?? "Student"
    );
  }
  if (patch.savedOpportunityIds !== undefined) {
    payload.savedOpportunityIds = patch.savedOpportunityIds.slice(0, 100);
  }
  if (patch.savedMaterialIds !== undefined) {
    payload.savedMaterialIds = patch.savedMaterialIds.slice(0, 100);
  }
  if (patch.completedLessons !== undefined) {
    payload.completedLessons = patch.completedLessons.slice(0, 300);
  }
  if (patch.completedDays !== undefined) {
    payload.completedDays = patch.completedDays.slice(0, 30);
  }
  if (patch.focusTasks !== undefined) {
    payload.focusTasks = patch.focusTasks.slice(0, 100);
  }

  try {
    await updateDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function syncWorkspaceProgressDoc(
  uid: string,
  patch: {
    applications?: Record<string, ApplicationRecord>;
    skillGap?: SkillGapAnalysis | null;
    testHistory?: TestAttemptRecord[];
    customLearningCategories?: CustomLearningCategory[];
    customTopicLinks?: Record<string, string>;
    dayWorkflows?: Record<number, DayWorkflowProgress>;
  }
): Promise<void> {
  const path = `users/${uid}/workspace/progress`;
  const ref = doc(db, "users", uid, "workspace", "progress");
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.applications !== undefined) payload.applications = patch.applications;
  if (patch.skillGap !== undefined) payload.skillGap = patch.skillGap;
  if (patch.testHistory !== undefined) payload.testHistory = patch.testHistory.slice(0, 100);
  if (patch.customLearningCategories !== undefined) {
    payload.customLearningCategories = patch.customLearningCategories.slice(0, 20);
  }
  if (patch.customTopicLinks !== undefined) payload.customTopicLinks = patch.customTopicLinks;
  if (patch.dayWorkflows !== undefined) payload.dayWorkflows = patch.dayWorkflows;

  try {
    await updateDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// === Conversations (AI Query Solver) ===

function sanitizeMessages(messages: AiChatMessage[]): AiChatMessage[] {
  return messages.slice(-100).map((m) => ({
    id: String(m.id || makeSafeDocId("msg")).slice(0, 128),
    role: m.role === "assistant" ? "assistant" : "user",
    content: String(m.content || "").slice(0, 20000),
    createdAt: String(m.createdAt || new Date().toISOString()).slice(0, 64),
  }));
}

export async function listConversations(uid: string): Promise<AiConversation[]> {
  const path = `users/${uid}/conversations`;
  try {
    const q = query(collection(db, "users", uid, "conversations"), where("uid", "==", uid), limit(50));
    const snap = await getDocs(q);
    const items: AiConversation[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        uid: String(data.uid || uid),
        title: String(data.title || "Untitled Conversation"),
        messages: Array.isArray(data.messages) ? (data.messages as AiChatMessage[]) : [],
        createdAtMs: toMillis(data.createdAt),
        updatedAtMs: toMillis(data.updatedAt),
      };
    });
    return items.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveConversation(params: {
  uid: string;
  conversationId?: string | null;
  title: string;
  messages: AiChatMessage[];
}): Promise<AiConversation> {
  const { uid, title, messages } = params;
  const id = params.conversationId || makeSafeDocId("conv");
  const path = `users/${uid}/conversations/${id}`;
  const ref = doc(db, "users", uid, "conversations", id);
  const cleanTitle = (title.trim() || "Career Query").slice(0, 140);
  const cleanMessages = sanitizeMessages(messages);

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        title: cleanTitle,
        messages: cleanMessages,
        updatedAt: serverTimestamp(),
      });
      const existingData = existingSnap.data();
      return {
        id,
        uid,
        title: cleanTitle,
        messages: cleanMessages,
        createdAtMs: toMillis(existingData.createdAt),
        updatedAtMs: Date.now(),
      };
    }

    await setDoc(ref, {
      uid,
      title: cleanTitle,
      messages: cleanMessages,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id,
      uid,
      title: cleanTitle,
      messages: cleanMessages,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function renameConversation(
  uid: string,
  conversationId: string,
  newTitle: string
): Promise<void> {
  const path = `users/${uid}/conversations/${conversationId}`;
  const clean = newTitle.trim().slice(0, 140);
  if (!clean) return;
  try {
    await updateDoc(doc(db, "users", uid, "conversations", conversationId), {
      title: clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteConversation(uid: string, conversationId: string): Promise<void> {
  const path = `users/${uid}/conversations/${conversationId}`;
  try {
    await deleteDoc(doc(db, "users", uid, "conversations", conversationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// === Student Projects ===

export async function listProjects(uid: string): Promise<StudentProject[]> {
  const path = `users/${uid}/projects`;
  try {
    const q = query(collection(db, "users", uid, "projects"), where("uid", "==", uid), limit(50));
    const snap = await getDocs(q);
    const items: StudentProject[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        uid: String(data.uid || uid),
        title: String(data.title || "Untitled Project"),
        description: String(data.description || ""),
        techStack: Array.isArray(data.techStack) ? (data.techStack as string[]) : [],
        status: (data.status as ProjectStatus) || "Planned",
        branch: typeof data.branch === "string" ? data.branch : undefined,
        repoUrl: typeof data.repoUrl === "string" ? data.repoUrl : undefined,
        demoUrl: typeof data.demoUrl === "string" ? data.demoUrl : undefined,
        createdAtMs: toMillis(data.createdAt),
        updatedAtMs: toMillis(data.updatedAt),
      };
    });
    return items.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveProject(
  uid: string,
  input: {
    id?: string;
    title: string;
    description: string;
    techStack: string[];
    status: ProjectStatus;
    branch?: string;
    repoUrl?: string;
    demoUrl?: string;
  }
): Promise<StudentProject> {
  const id = input.id || makeSafeDocId("proj");
  const path = `users/${uid}/projects/${id}`;
  const ref = doc(db, "users", uid, "projects", id);

  const baseFields: Record<string, unknown> = {
    title: input.title.trim().slice(0, 120),
    description: input.description.trim().slice(0, 2000),
    techStack: input.techStack.map((t) => t.trim().slice(0, 60)).filter(Boolean).slice(0, 25),
    status: input.status,
    updatedAt: serverTimestamp(),
  };
  if (input.branch?.trim()) baseFields.branch = input.branch.trim().slice(0, 100);
  if (input.repoUrl?.trim()) baseFields.repoUrl = input.repoUrl.trim().slice(0, 300);
  if (input.demoUrl?.trim()) baseFields.demoUrl = input.demoUrl.trim().slice(0, 300);

  try {
    if (input.id) {
      await updateDoc(ref, baseFields);
      const snap = await getDoc(ref);
      const createdMs = snap.exists() ? toMillis(snap.data().createdAt) : Date.now();
      return {
        id,
        uid,
        title: String(baseFields.title),
        description: String(baseFields.description),
        techStack: baseFields.techStack as string[],
        status: input.status,
        branch: typeof baseFields.branch === "string" ? baseFields.branch : undefined,
        repoUrl: typeof baseFields.repoUrl === "string" ? baseFields.repoUrl : undefined,
        demoUrl: typeof baseFields.demoUrl === "string" ? baseFields.demoUrl : undefined,
        createdAtMs: createdMs,
        updatedAtMs: Date.now(),
      };
    }

    await setDoc(ref, {
      uid,
      ...baseFields,
      createdAt: serverTimestamp(),
    });
    return {
      id,
      uid,
      title: String(baseFields.title),
      description: String(baseFields.description),
      techStack: baseFields.techStack as string[],
      status: input.status,
      branch: typeof baseFields.branch === "string" ? baseFields.branch : undefined,
      repoUrl: typeof baseFields.repoUrl === "string" ? baseFields.repoUrl : undefined,
      demoUrl: typeof baseFields.demoUrl === "string" ? baseFields.demoUrl : undefined,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, input.id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteProject(uid: string, projectId: string): Promise<void> {
  const path = `users/${uid}/projects/${projectId}`;
  try {
    await deleteDoc(doc(db, "users", uid, "projects", projectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// === Saved Roadmaps ===

export async function listSavedRoadmaps(uid: string): Promise<SavedRoadmapRecord[]> {
  const path = `users/${uid}/roadmaps`;
  try {
    const q = query(collection(db, "users", uid, "roadmaps"), where("uid", "==", uid), limit(30));
    const snap = await getDocs(q);
    const items: SavedRoadmapRecord[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        uid: String(data.uid || uid),
        title: String(data.title || "30-Day Career Roadmap"),
        targetRole: String(data.targetRole || ""),
        branch: String(data.branch || ""),
        roadmapData: data.roadmapData as CareerRoadmap,
        completedDays: Array.isArray(data.completedDays) ? (data.completedDays as number[]) : [],
        isActive: Boolean(data.isActive),
        createdAtMs: toMillis(data.createdAt),
        updatedAtMs: toMillis(data.updatedAt),
      };
    });
    return items.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveRoadmapSnapshot(params: {
  uid: string;
  roadmap: CareerRoadmap;
  branch: string;
  completedDays: number[];
}): Promise<SavedRoadmapRecord> {
  const { uid, roadmap, branch, completedDays } = params;
  const id = makeSafeDocId("roadmap");
  const path = `users/${uid}/roadmaps/${id}`;
  const ref = doc(db, "users", uid, "roadmaps", id);

  try {
    const existingList = await listSavedRoadmaps(uid);
    await Promise.all(
      existingList
        .filter((r) => r.isActive)
        .map((r) =>
          updateDoc(doc(db, "users", uid, "roadmaps", r.id), {
            isActive: false,
            updatedAt: serverTimestamp(),
          })
        )
    );

    const recordPayload = {
      uid,
      title: (roadmap.title || "30-Day Career Roadmap").slice(0, 160),
      targetRole: (roadmap.targetRole || "Career Goal").slice(0, 120),
      branch: (branch || "General").slice(0, 100),
      roadmapData: JSON.parse(JSON.stringify(roadmap)) as Record<string, unknown>,
      completedDays: completedDays.slice(0, 30),
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(ref, recordPayload);
    return {
      id,
      uid,
      title: recordPayload.title,
      targetRole: recordPayload.targetRole,
      branch: recordPayload.branch,
      roadmapData: roadmap,
      completedDays: completedDays.slice(0, 30),
      isActive: true,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSavedRoadmapDays(
  uid: string,
  roadmapId: string,
  completedDays: number[]
): Promise<void> {
  const path = `users/${uid}/roadmaps/${roadmapId}`;
  try {
    await updateDoc(doc(db, "users", uid, "roadmaps", roadmapId), {
      completedDays: completedDays.slice(0, 30),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function activateSavedRoadmap(uid: string, targetId: string): Promise<void> {
  const path = `users/${uid}/roadmaps/${targetId}`;
  try {
    const all = await listSavedRoadmaps(uid);
    await Promise.all(
      all.map((r) =>
        updateDoc(doc(db, "users", uid, "roadmaps", r.id), {
          isActive: r.id === targetId,
          updatedAt: serverTimestamp(),
        })
      )
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSavedRoadmap(uid: string, roadmapId: string): Promise<void> {
  const path = `users/${uid}/roadmaps/${roadmapId}`;
  try {
    await deleteDoc(doc(db, "users", uid, "roadmaps", roadmapId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// === Recent Activity ===

export async function listActivities(uid: string): Promise<WorkspaceActivity[]> {
  const path = `users/${uid}/activities`;
  try {
    const q = query(collection(db, "users", uid, "activities"), where("uid", "==", uid), limit(30));
    const snap = await getDocs(q);
    const items: WorkspaceActivity[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        uid: String(data.uid || uid),
        type: (data.type as ActivityEventType) || "profile",
        title: String(data.title || "Workspace update"),
        detail: String(data.detail || ""),
        createdAtMs: toMillis(data.createdAt),
      };
    });
    return items.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function recordActivity(
  uid: string,
  event: { type: ActivityEventType; title: string; detail: string }
): Promise<void> {
  const id = makeSafeDocId("act");
  const path = `users/${uid}/activities/${id}`;
  try {
    await setDoc(doc(db, "users", uid, "activities", id), {
      uid,
      type: event.type,
      title: event.title.trim().slice(0, 140) || "Activity",
      detail: event.detail.trim().slice(0, 300),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    // Log structured context cleanly without breaking UI flow for non-blocking activity telemetry
    console.warn("Activity log skipped:", path, error);
  }
}

// === Personal Notifications ===

export async function listNotifications(uid: string): Promise<AppNotification[]> {
  const path = `users/${uid}/notifications`;
  try {
    const q = query(collection(db, "users", uid, "notifications"), where("uid", "==", uid), limit(50));
    const snap = await getDocs(q);
    const items: AppNotification[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        uid: String(data.uid || uid),
        category: (data.category as NotificationType) || "account",
        title: String(data.title || "Notification"),
        message: String(data.message || ""),
        read: Boolean(data.read),
        targetPage: typeof data.targetPage === "string" ? (data.targetPage as NavPage) : undefined,
        createdAtMs: toMillis(data.createdAt),
        updatedAtMs: toMillis(data.updatedAt),
      };
    });
    return items.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createNotification(
  uid: string,
  input: {
    category: NotificationType;
    title: string;
    message: string;
    targetPage?: NavPage;
  }
): Promise<AppNotification> {
  const id = makeSafeDocId("notif");
  const path = `users/${uid}/notifications/${id}`;
  const cleanTitle = input.title.trim().slice(0, 140) || "Notification";
  const cleanMessage = input.message.trim().slice(0, 400);
  const payload: Record<string, unknown> = {
    uid,
    category: input.category,
    title: cleanTitle,
    message: cleanMessage,
    read: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.targetPage) {
    payload.targetPage = input.targetPage;
  }

  try {
    await setDoc(doc(db, "users", uid, "notifications", id), payload);
    const now = Date.now();
    return {
      id,
      uid,
      category: input.category,
      title: cleanTitle,
      message: cleanMessage,
      read: false,
      targetPage: input.targetPage,
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markNotificationRead(
  uid: string,
  notificationId: string,
  read = true
): Promise<void> {
  const path = `users/${uid}/notifications/${notificationId}`;
  try {
    await updateDoc(doc(db, "users", uid, "notifications", notificationId), {
      read,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markAllNotificationsRead(
  uid: string,
  notificationIds: string[]
): Promise<void> {
  await Promise.all(
    notificationIds.map((id) =>
      updateDoc(doc(db, "users", uid, "notifications", id), {
        read: true,
        updatedAt: serverTimestamp(),
      }).catch(() => undefined)
    )
  );
}

export async function deleteNotification(uid: string, notificationId: string): Promise<void> {
  const path = `users/${uid}/notifications/${notificationId}`;
  try {
    await deleteDoc(doc(db, "users", uid, "notifications", notificationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// === Course PDF Library (Firebase Storage + Firestore + Backend/Firestore RBAC) ===

const MAX_PDF_BYTES = 25 * 1024 * 1024; // 25 MB
const BOOTSTRAPPED_ADMIN_EMAIL = "nidheeshyadla@gmail.com";

export type PdfAdminActionType =
  | "upload_pdf"
  | "edit_pdf"
  | "publish_pdf"
  | "unpublish_pdf"
  | "delete_pdf"
  | "manage_branch"
  | "manage_subject"
  | "manage_semester"
  | "manage_request";

async function getCurrentFirebaseIdToken(forceRefresh = false): Promise<string | null> {
  const user = auth.currentUser;
  if (!user || typeof user.getIdToken !== "function") return null;
  try {
    return await user.getIdToken(forceRefresh);
  } catch {
    return null;
  }
}

export async function resolveUserPdfRole(params: {
  uid: string;
  email?: string | null;
  emailVerified?: boolean;
}): Promise<UserPdfRoleInfo> {
  if (!params.uid) {
    return { role: "student", isAdmin: false, verifiedBy: "designated-account" };
  }

  // 1. Verify Firebase ID token on the backend server (/api/auth/role)
  const idToken = await getCurrentFirebaseIdToken();
  if (idToken && typeof fetch === "function") {
    try {
      const res = await fetch("/api/auth/role", {
        method: "GET",
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { isAdmin?: boolean; role?: string };
        if (data.isAdmin === true || data.role === "admin") {
          return { role: "admin", isAdmin: true, verifiedBy: "backend-token" };
        }
      }
    } catch {
      // Fallback to Firestore admin role check if backend endpoint is temporarily unreachable
    }
  }

  // 2. Check trusted Firestore /admins/{uid} document (never user-editable profile fields)
  try {
    const snap = await getDoc(doc(db, "admins", params.uid));
    if (snap.exists()) {
      return { role: "admin", isAdmin: true, verifiedBy: "firestore-admin-doc" };
    }
  } catch {
    // Student accounts receive permission denied or missing doc; treat as student
  }

  // 3. Designated verified administrator fallback check (still enforced independently in Firestore & Storage rules)
  if (
    params.email &&
    params.email.trim().toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL &&
    params.emailVerified === true
  ) {
    return { role: "admin", isAdmin: true, verifiedBy: "designated-account" };
  }

  return { role: "student", isAdmin: false, verifiedBy: "designated-account" };
}

export async function checkIsPdfAdmin(params: {
  uid: string;
  email?: string | null;
  emailVerified?: boolean;
}): Promise<boolean> {
  const info = await resolveUserPdfRole(params);
  return info.isAdmin;
}

export async function verifyAdminActionOnBackend(action: PdfAdminActionType): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error("Authentication required. Please sign in with the designated administrator account.");
  }

  const idToken = await getCurrentFirebaseIdToken();
  if (!idToken) {
    throw new Error("Could not obtain a verified Firebase session token. Please sign in again.");
  }

  // Enforce backend verification when running inside the app
  if (typeof fetch === "function") {
    const res = await fetch("/api/admin/verify-action", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ action }),
    });

    if (res.ok) {
      return;
    }

    let serverMessage = "";
    try {
      const payload = (await res.json()) as { error?: string };
      serverMessage = payload.error || "";
    } catch {
      serverMessage = "";
    }

    if (res.status === 401 || res.status === 403) {
      // Allow /admins/{uid} delegated admins if backend verified token as student but /admins/{uid} exists
      if (res.status === 403) {
        const adminDoc = await getDoc(doc(db, "admins", user.uid)).catch(() => null);
        if (adminDoc?.exists()) return;
      }
      throw new Error(
        serverMessage ||
          "Administrator authorization denied. Only the designated administrator account can perform this operation."
      );
    }
  }
}

export async function listPdfBranches(isAdmin = false): Promise<PdfBranchRecord[]> {
  const path = "pdfBranches";
  try {
    const q = isAdmin
      ? query(collection(db, "pdfBranches"), limit(60))
      : query(collection(db, "pdfBranches"), where("isActive", "==", true), limit(60));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name || ""),
          shortLabel: String(data.shortLabel || ""),
          description: String(data.description || ""),
          createdByUid: String(data.createdByUid || ""),
          isActive: Boolean(data.isActive),
          createdAtMs: toMillis(data.createdAt),
          updatedAtMs: toMillis(data.updatedAt),
        };
      })
      .filter((b) => b.name.length > 0 && (isAdmin || b.isActive))
      .sort((a, b) => a.name.localeCompare(b.name));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createPdfBranch(params: {
  uid: string;
  name: string;
  shortLabel: string;
  description: string;
}): Promise<PdfBranchRecord> {
  await verifyAdminActionOnBackend("manage_branch");
  const id = makeSafeDocId("branch");
  const path = `pdfBranches/${id}`;
  const cleanName = params.name.trim().slice(0, 120);
  const cleanShort = params.shortLabel.trim().slice(0, 30) || cleanName.slice(0, 12);
  const cleanDesc = params.description.trim().slice(0, 240);

  if (cleanName.length < 2 || cleanShort.length < 2) {
    throw new Error("Branch name and short label must be at least 2 characters.");
  }

  try {
    await setDoc(doc(db, "pdfBranches", id), {
      name: cleanName,
      shortLabel: cleanShort,
      description: cleanDesc,
      createdByUid: params.uid,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const now = Date.now();
    return {
      id,
      name: cleanName,
      shortLabel: cleanShort,
      description: cleanDesc,
      createdByUid: params.uid,
      isActive: true,
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePdfBranch(
  branchId: string,
  updates: {
    name?: string;
    shortLabel?: string;
    description?: string;
    isActive?: boolean;
  }
): Promise<void> {
  await verifyAdminActionOnBackend("manage_branch");
  const path = `pdfBranches/${branchId}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.name !== undefined) payload.name = updates.name.trim().slice(0, 120);
  if (updates.shortLabel !== undefined) payload.shortLabel = updates.shortLabel.trim().slice(0, 30);
  if (updates.description !== undefined) payload.description = updates.description.trim().slice(0, 240);
  if (updates.isActive !== undefined) payload.isActive = updates.isActive;
  try {
    await updateDoc(doc(db, "pdfBranches", branchId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePdfBranch(branchId: string): Promise<void> {
  await verifyAdminActionOnBackend("manage_branch");
  const path = `pdfBranches/${branchId}`;
  try {
    await deleteDoc(doc(db, "pdfBranches", branchId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// === Admin-Managed Subjects & Semesters ===

export async function listPdfSubjects(isAdmin = false): Promise<PdfSubjectRecord[]> {
  const path = "pdfSubjects";
  try {
    const q = isAdmin
      ? query(collection(db, "pdfSubjects"), limit(200))
      : query(collection(db, "pdfSubjects"), where("isActive", "==", true), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name || ""),
          code: typeof data.code === "string" ? data.code : "",
          branch: String(data.branch || ""),
          semester: String(data.semester || "Semester 1"),
          regulation: typeof data.regulation === "string" ? data.regulation : "",
          createdByUid: String(data.createdByUid || ""),
          isActive: Boolean(data.isActive),
          createdAtMs: toMillis(data.createdAt),
          updatedAtMs: toMillis(data.updatedAt),
        };
      })
      .filter((s) => s.name.length > 0 && (isAdmin || s.isActive))
      .sort((a, b) => a.name.localeCompare(b.name));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createPdfSubject(params: {
  uid: string;
  name: string;
  code?: string;
  branch: string;
  semester: string;
  regulation?: string;
}): Promise<PdfSubjectRecord> {
  await verifyAdminActionOnBackend("manage_subject");
  const id = makeSafeDocId("subj");
  const path = `pdfSubjects/${id}`;
  const cleanName = params.name.trim().slice(0, 120);
  const cleanCode = (params.code || "").trim().slice(0, 30);
  const cleanBranch = params.branch.trim().slice(0, 120);
  const cleanSemester = params.semester.trim().slice(0, 40);
  const cleanRegulation = (params.regulation || "").trim().slice(0, 40);

  if (cleanName.length < 2) {
    throw new Error("Subject name must be at least 2 characters.");
  }

  const payload: Record<string, unknown> = {
    name: cleanName,
    branch: cleanBranch,
    semester: cleanSemester,
    createdByUid: params.uid,
    isActive: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (cleanCode) payload.code = cleanCode;
  if (cleanRegulation) payload.regulation = cleanRegulation;

  try {
    await setDoc(doc(db, "pdfSubjects", id), payload);
    const now = Date.now();
    return {
      id,
      name: cleanName,
      code: cleanCode || undefined,
      branch: cleanBranch,
      semester: cleanSemester,
      regulation: cleanRegulation || undefined,
      createdByUid: params.uid,
      isActive: true,
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePdfSubject(
  subjectId: string,
  updates: {
    name?: string;
    code?: string;
    branch?: string;
    semester?: string;
    regulation?: string;
    isActive?: boolean;
  }
): Promise<void> {
  await verifyAdminActionOnBackend("manage_subject");
  const path = `pdfSubjects/${subjectId}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.name !== undefined) payload.name = updates.name.trim().slice(0, 120);
  if (updates.code !== undefined) payload.code = updates.code.trim().slice(0, 30);
  if (updates.branch !== undefined) payload.branch = updates.branch.trim().slice(0, 120);
  if (updates.semester !== undefined) payload.semester = updates.semester.trim().slice(0, 40);
  if (updates.regulation !== undefined) payload.regulation = updates.regulation.trim().slice(0, 40);
  if (updates.isActive !== undefined) payload.isActive = updates.isActive;
  try {
    await updateDoc(doc(db, "pdfSubjects", subjectId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePdfSubject(subjectId: string): Promise<void> {
  await verifyAdminActionOnBackend("manage_subject");
  const path = `pdfSubjects/${subjectId}`;
  try {
    await deleteDoc(doc(db, "pdfSubjects", subjectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listPdfSemesters(isAdmin = false): Promise<PdfSemesterRecord[]> {
  const path = "pdfSemesters";
  try {
    const q = isAdmin
      ? query(collection(db, "pdfSemesters"), limit(30))
      : query(collection(db, "pdfSemesters"), where("isActive", "==", true), limit(30));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name || ""),
          academicYear: String(data.academicYear || ""),
          order: Number(data.order) || 1,
          createdByUid: String(data.createdByUid || ""),
          isActive: Boolean(data.isActive),
          createdAtMs: toMillis(data.createdAt),
          updatedAtMs: toMillis(data.updatedAt),
        };
      })
      .filter((s) => s.name.length > 0 && (isAdmin || s.isActive))
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createPdfSemester(params: {
  uid: string;
  name: string;
  academicYear: string;
  order: number;
}): Promise<PdfSemesterRecord> {
  await verifyAdminActionOnBackend("manage_semester");
  const id = makeSafeDocId("sem");
  const path = `pdfSemesters/${id}`;
  const cleanName = params.name.trim().slice(0, 40);
  const cleanYear = params.academicYear.trim().slice(0, 40);
  const safeOrder = Math.max(1, Math.min(20, Math.round(Number(params.order) || 1)));

  if (cleanName.length < 2 || cleanYear.length < 2) {
    throw new Error("Semester name and academic year are required.");
  }

  try {
    await setDoc(doc(db, "pdfSemesters", id), {
      name: cleanName,
      academicYear: cleanYear,
      order: safeOrder,
      createdByUid: params.uid,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const now = Date.now();
    return {
      id,
      name: cleanName,
      academicYear: cleanYear,
      order: safeOrder,
      createdByUid: params.uid,
      isActive: true,
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePdfSemester(
  semesterId: string,
  updates: {
    name?: string;
    academicYear?: string;
    order?: number;
    isActive?: boolean;
  }
): Promise<void> {
  await verifyAdminActionOnBackend("manage_semester");
  const path = `pdfSemesters/${semesterId}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.name !== undefined) payload.name = updates.name.trim().slice(0, 40);
  if (updates.academicYear !== undefined) payload.academicYear = updates.academicYear.trim().slice(0, 40);
  if (updates.order !== undefined) {
    payload.order = Math.max(1, Math.min(20, Math.round(Number(updates.order) || 1)));
  }
  if (updates.isActive !== undefined) payload.isActive = updates.isActive;
  try {
    await updateDoc(doc(db, "pdfSemesters", semesterId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePdfSemester(semesterId: string): Promise<void> {
  await verifyAdminActionOnBackend("manage_semester");
  const path = `pdfSemesters/${semesterId}`;
  try {
    await deleteDoc(doc(db, "pdfSemesters", semesterId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function mapCoursePdfDoc(id: string, data: Record<string, unknown>): CoursePdfResource {
  return {
    id,
    uploaderUid: String(data.uploaderUid || ""),
    uploaderName: String(data.uploaderName || "Admin"),
    title: String(data.title || "Untitled PDF"),
    description: String(data.description || ""),
    branch: String(data.branch || ""),
    subject: String(data.subject || ""),
    semester: String(data.semester || "Semester 1"),
    academicYear: String(data.academicYear || ""),
    regulation: typeof data.regulation === "string" ? data.regulation : "",
    moduleUnit: String(data.moduleUnit || ""),
    courseCategory: String(data.courseCategory || ""),
    materialType: (data.materialType as CoursePdfMaterialType) || "Complete subject notes",
    fileName: String(data.fileName || "document.pdf"),
    storagePath: String(data.storagePath || ""),
    downloadUrl: String(data.downloadUrl || ""),
    sizeBytes: Number(data.sizeBytes) || 0,
    isAvailable: Boolean(data.isAvailable),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

export async function listCoursePdfs(isAdmin = false): Promise<CoursePdfResource[]> {
  const path = "coursePdfs";
  try {
    const q = isAdmin
      ? query(collection(db, "coursePdfs"), limit(150))
      : query(collection(db, "coursePdfs"), where("isAvailable", "==", true), limit(150));
    const snap = await getDocs(q);
    const items: CoursePdfResource[] = snap.docs
      .map((d) => mapCoursePdfDoc(d.id, d.data() as Record<string, unknown>))
      .filter((item) => {
        if (isAdmin) return true;
        return (
          item.isAvailable &&
          item.downloadUrl.startsWith("https://") &&
          item.storagePath.length > 0 &&
          item.sizeBytes > 0
        );
      });
    return items.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function validateRealPdfFile(file: File): Promise<void> {
  const isPdfMime =
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (!isPdfMime) {
    throw new Error("Only genuine PDF (.pdf) files can be uploaded to the Course PDF Library.");
  }
  if (file.size <= 0 || file.size > MAX_PDF_BYTES) {
    throw new Error("PDF file must be greater than 0 bytes and under 25 MB.");
  }
  if (typeof file.slice === "function") {
    const headerBuffer = await file.slice(0, 5).arrayBuffer();
    const headerText = new TextDecoder("ascii").decode(headerBuffer);
    if (!headerText.startsWith("%PDF-")) {
      throw new Error(
        "The selected file does not contain a valid %PDF- signature. Please upload an authentic PDF document."
      );
    }
  }
}

export async function uploadAndPublishCoursePdf(params: {
  uid: string;
  uploaderName: string;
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
  onProgress?: (pct: number) => void;
}): Promise<CoursePdfResource> {
  await verifyAdminActionOnBackend("upload_pdf");
  const { file, uid } = params;
  await validateRealPdfFile(file);

  const pdfId = makeSafeDocId("pdf");
  const baseSafe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 170) || `${pdfId}.pdf`;
  const safeFileName = baseSafe.toLowerCase().endsWith(".pdf") ? baseSafe : `${baseSafe}.pdf`;
  const storagePath = `course_pdfs/${uid}/${pdfId}_${safeFileName}`;
  const fileRef = storageRef(storage, storagePath);

  const downloadUrl = await new Promise<string>((resolve, reject) => {
    const uploadTask = uploadBytesResumable(fileRef, file, {
      contentType: "application/pdf",
    });

    uploadTask.on(
      "state_changed",
      (snapshot) => {
        if (snapshot.totalBytes > 0 && params.onProgress) {
          params.onProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
        }
      },
      (error) => {
        reject(
          new Error(
            error.message ||
              "Firebase Storage upload failed. Verify Firebase Storage rules and authorized admin permissions."
          )
        );
      },
      async () => {
        try {
          const url = await getDownloadURL(uploadTask.snapshot.ref);
          resolve(url);
        } catch (err) {
          reject(err);
        }
      }
    );
  });

  const firestorePath = `coursePdfs/${pdfId}`;
  const cleanTitle = params.title.trim().slice(0, 160);
  const cleanDesc = params.description.trim().slice(0, 1000);
  const cleanBranch = params.branch.trim().slice(0, 120);
  const cleanSubject = params.subject.trim().slice(0, 120);
  const cleanSemester = params.semester.trim().slice(0, 40);
  const cleanYear = params.academicYear.trim().slice(0, 40);
  const cleanRegulation = (params.regulation || "").trim().slice(0, 40);
  const cleanUnit = params.moduleUnit.trim().slice(0, 80);
  const cleanCategory = params.courseCategory.trim().slice(0, 80);
  const cleanUploader = params.uploaderName.trim().slice(0, 100) || "Administrator";
  const publishState = params.isAvailable !== false;

  try {
    await setDoc(doc(db, "coursePdfs", pdfId), {
      uploaderUid: uid,
      uploaderName: cleanUploader,
      title: cleanTitle,
      description: cleanDesc,
      branch: cleanBranch,
      subject: cleanSubject,
      semester: cleanSemester,
      academicYear: cleanYear,
      regulation: cleanRegulation,
      moduleUnit: cleanUnit,
      courseCategory: cleanCategory,
      materialType: params.materialType,
      fileName: safeFileName,
      storagePath,
      downloadUrl,
      sizeBytes: file.size,
      isAvailable: publishState,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const now = Date.now();
    return {
      id: pdfId,
      uploaderUid: uid,
      uploaderName: cleanUploader,
      title: cleanTitle,
      description: cleanDesc,
      branch: cleanBranch,
      subject: cleanSubject,
      semester: cleanSemester,
      academicYear: cleanYear,
      regulation: cleanRegulation,
      moduleUnit: cleanUnit,
      courseCategory: cleanCategory,
      materialType: params.materialType,
      fileName: safeFileName,
      storagePath,
      downloadUrl,
      sizeBytes: file.size,
      isAvailable: publishState,
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, firestorePath);
  }
}

export async function updateCoursePdfDetails(params: {
  uid: string;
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
}): Promise<CoursePdfResource> {
  await verifyAdminActionOnBackend("edit_pdf");
  const { pdf, uid, replacementFile } = params;

  let nextFileName = pdf.fileName;
  let nextStoragePath = pdf.storagePath;
  let nextDownloadUrl = pdf.downloadUrl;
  let nextSizeBytes = pdf.sizeBytes;

  if (replacementFile) {
    await validateRealPdfFile(replacementFile);
    const baseSafe =
      replacementFile.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 170) || `${pdf.id}.pdf`;
    nextFileName = baseSafe.toLowerCase().endsWith(".pdf") ? baseSafe : `${baseSafe}.pdf`;
    nextStoragePath = `course_pdfs/${uid}/${pdf.id}_${Date.now()}_${nextFileName}`;
    const newRef = storageRef(storage, nextStoragePath);

    nextDownloadUrl = await new Promise<string>((resolve, reject) => {
      const task = uploadBytesResumable(newRef, replacementFile, {
        contentType: "application/pdf",
      });
      task.on(
        "state_changed",
        (snap) => {
          if (snap.totalBytes > 0 && params.onProgress) {
            params.onProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
          }
        },
        (err) => reject(new Error(err.message || "Replacement PDF upload failed.")),
        async () => {
          try {
            resolve(await getDownloadURL(task.snapshot.ref));
          } catch (err) {
            reject(err);
          }
        }
      );
    });
    nextSizeBytes = replacementFile.size;
  }

  const cleanTitle = params.title.trim().slice(0, 160);
  const cleanDesc = params.description.trim().slice(0, 1000);
  const cleanBranch = params.branch.trim().slice(0, 120);
  const cleanSubject = params.subject.trim().slice(0, 120);
  const cleanSemester = params.semester.trim().slice(0, 40);
  const cleanYear = params.academicYear.trim().slice(0, 40);
  const cleanRegulation = (params.regulation || "").trim().slice(0, 40);
  const cleanUnit = params.moduleUnit.trim().slice(0, 80);
  const cleanCategory = params.courseCategory.trim().slice(0, 80);

  const firestorePath = `coursePdfs/${pdf.id}`;
  try {
    await updateDoc(doc(db, "coursePdfs", pdf.id), {
      title: cleanTitle,
      description: cleanDesc,
      branch: cleanBranch,
      subject: cleanSubject,
      semester: cleanSemester,
      academicYear: cleanYear,
      regulation: cleanRegulation,
      moduleUnit: cleanUnit,
      courseCategory: cleanCategory,
      materialType: params.materialType,
      fileName: nextFileName,
      storagePath: nextStoragePath,
      downloadUrl: nextDownloadUrl,
      sizeBytes: nextSizeBytes,
      isAvailable: params.isAvailable,
      updatedAt: serverTimestamp(),
    });

    if (replacementFile && pdf.storagePath && pdf.storagePath !== nextStoragePath) {
      await deleteObject(storageRef(storage, pdf.storagePath)).catch(() => undefined);
    }

    return {
      ...pdf,
      title: cleanTitle,
      description: cleanDesc,
      branch: cleanBranch,
      subject: cleanSubject,
      semester: cleanSemester,
      academicYear: cleanYear,
      regulation: cleanRegulation,
      moduleUnit: cleanUnit,
      courseCategory: cleanCategory,
      materialType: params.materialType,
      fileName: nextFileName,
      storagePath: nextStoragePath,
      downloadUrl: nextDownloadUrl,
      sizeBytes: nextSizeBytes,
      isAvailable: params.isAvailable,
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, firestorePath);
  }
}

export async function updateCoursePdfPublishState(
  pdfId: string,
  isAvailable: boolean
): Promise<void> {
  await verifyAdminActionOnBackend(isAvailable ? "publish_pdf" : "unpublish_pdf");
  const path = `coursePdfs/${pdfId}`;
  try {
    await updateDoc(doc(db, "coursePdfs", pdfId), {
      isAvailable,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCoursePdf(pdfId: string, storagePath?: string): Promise<void> {
  await verifyAdminActionOnBackend("delete_pdf");
  const path = `coursePdfs/${pdfId}`;
  try {
    await deleteDoc(doc(db, "coursePdfs", pdfId));
    if (storagePath) {
      await deleteObject(storageRef(storage, storagePath)).catch(() => undefined);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// === Course PDF Requests ===

function mapPdfRequestDoc(
  id: string,
  data: Record<string, unknown>,
  fallbackUid: string
): CoursePdfRequest {
  return {
    id,
    uid: String(data.uid || fallbackUid),
    studentName: typeof data.studentName === "string" ? data.studentName : undefined,
    branch: String(data.branch || ""),
    regulation: typeof data.regulation === "string" ? data.regulation : undefined,
    academicYear: typeof data.academicYear === "string" ? data.academicYear : undefined,
    courseName: String(data.courseName || ""),
    subjectName: String(data.subjectName || ""),
    semester: String(data.semester || ""),
    moduleUnit: typeof data.moduleUnit === "string" ? data.moduleUnit : undefined,
    materialType: (data.materialType as CoursePdfMaterialType) || "Complete subject notes",
    description: String(data.description || ""),
    status: (data.status as PdfRequestStatus) || "Requested",
    adminNote: typeof data.adminNote === "string" ? data.adminNote : undefined,
    fulfilledPdfId: typeof data.fulfilledPdfId === "string" ? data.fulfilledPdfId : undefined,
    fulfilledPdfTitle:
      typeof data.fulfilledPdfTitle === "string" ? data.fulfilledPdfTitle : undefined,
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

export async function listPdfRequests(uid: string, isAdmin = false): Promise<CoursePdfRequest[]> {
  const path = "pdfRequests";
  try {
    const globalQuery = isAdmin
      ? query(collection(db, "pdfRequests"), limit(150))
      : query(collection(db, "pdfRequests"), where("uid", "==", uid), limit(75));

    const [globalSnap, legacySnap] = await Promise.all([
      getDocs(globalQuery),
      getDocs(query(collection(db, "users", uid, "pdfRequests"), where("uid", "==", uid), limit(50))).catch(
        () => null
      ),
    ]);

    const merged = new Map<string, CoursePdfRequest>();
    globalSnap.docs.forEach((d) => {
      merged.set(d.id, mapPdfRequestDoc(d.id, d.data() as Record<string, unknown>, uid));
    });
    if (legacySnap) {
      legacySnap.docs.forEach((d) => {
        if (!merged.has(d.id)) {
          merged.set(d.id, mapPdfRequestDoc(d.id, d.data() as Record<string, unknown>, uid));
        }
      });
    }

    return Array.from(merged.values()).sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitPdfRequest(
  uid: string,
  studentName: string,
  input: {
    branch: string;
    regulation?: string;
    academicYear?: string;
    courseName: string;
    subjectName: string;
    semester: string;
    moduleUnit?: string;
    materialType: CoursePdfMaterialType;
    description: string;
  }
): Promise<CoursePdfRequest> {
  const id = makeSafeDocId("pdfreq");
  const path = `pdfRequests/${id}`;
  const cleanStudentName = studentName.trim().slice(0, 100) || "Student";
  const cleanRegulation = (input.regulation || "").trim().slice(0, 40);
  const cleanYear = (input.academicYear || "").trim().slice(0, 40);
  const cleanModule = (input.moduleUnit || "").trim().slice(0, 80);

  const payload: Record<string, unknown> = {
    uid,
    studentName: cleanStudentName,
    branch: input.branch.trim().slice(0, 120),
    courseName: input.courseName.trim().slice(0, 140),
    subjectName: input.subjectName.trim().slice(0, 140),
    semester: input.semester.trim().slice(0, 40),
    materialType: input.materialType,
    description: input.description.trim().slice(0, 1000),
    status: "Requested" as PdfRequestStatus,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (cleanRegulation) payload.regulation = cleanRegulation;
  if (cleanYear) payload.academicYear = cleanYear;
  if (cleanModule) payload.moduleUnit = cleanModule;

  try {
    await setDoc(doc(db, "pdfRequests", id), payload);
    const now = Date.now();
    return {
      id,
      uid,
      studentName: cleanStudentName,
      branch: String(payload.branch),
      regulation: cleanRegulation || undefined,
      academicYear: cleanYear || undefined,
      courseName: String(payload.courseName),
      subjectName: String(payload.subjectName),
      semester: String(payload.semester),
      moduleUnit: cleanModule || undefined,
      materialType: input.materialType,
      description: String(payload.description),
      status: "Requested",
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePdfRequestStatus(params: {
  requestUid: string;
  requestId: string;
  status: PdfRequestStatus;
  adminNote?: string;
  fulfilledPdfId?: string;
  fulfilledPdfTitle?: string;
}): Promise<void> {
  await verifyAdminActionOnBackend("manage_request");
  const path = `pdfRequests/${params.requestId}`;
  const payload: Record<string, unknown> = {
    status: params.status,
    updatedAt: serverTimestamp(),
  };
  if (params.adminNote !== undefined) {
    payload.adminNote = params.adminNote.trim().slice(0, 400);
  }
  if (params.fulfilledPdfId) payload.fulfilledPdfId = params.fulfilledPdfId.slice(0, 128);
  if (params.fulfilledPdfTitle) payload.fulfilledPdfTitle = params.fulfilledPdfTitle.slice(0, 160);

  try {
    const globalRef = doc(db, "pdfRequests", params.requestId);
    const globalSnap = await getDoc(globalRef);
    if (globalSnap.exists()) {
      await updateDoc(globalRef, payload);
    } else {
      await updateDoc(
        doc(db, "users", params.requestUid, "pdfRequests", params.requestId),
        payload
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePdfRequest(uid: string, requestId: string): Promise<void> {
  const path = `pdfRequests/${requestId}`;
  try {
    const globalRef = doc(db, "pdfRequests", requestId);
    const globalSnap = await getDoc(globalRef).catch(() => null);
    if (globalSnap?.exists()) {
      await deleteDoc(globalRef);
    } else {
      await deleteDoc(doc(db, "users", uid, "pdfRequests", requestId));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
