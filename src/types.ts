export type NavPage =
  | "dashboard"
  | "profile"
  | "my-profile"
  | "opportunities"
  | "internships"
  | "skill-gap"
  | "roadmap"
  | "video-learning"
  | "english-learning"
  | "pdf-library"
  | "ai-query-solver"
  | "conversations"
  | "projects"
  | "practice-tests"
  | "focus";

export type AuthView = "signin" | "signup" | "register" | "forgot-password";

export type WorkType = "Remote" | "Hybrid" | "On-site" | "Open to All";

export interface CareerProfile {
  displayName: string;
  educationLevel: string;
  degree: string;
  branch: string;
  specialization?: string;
  graduationYear: string;
  skills: string[];
  interests: string[];
  targetRole: string;
  workType: WorkType;
  preferredLocation: string;
  weeklyHours: number;
}

export type OpportunityCategory = "Internship" | "Fresher Job" | "Learning Program";
export type OpportunitySourceType = "demo" | "external-portal";

export interface PortalLinkItem {
  label: string;
  url: string;
}

export interface Opportunity {
  id: string;
  title: string;
  organization?: string;
  category: OpportunityCategory;
  opportunityCategory?: string;
  domain: string;
  workType?: "Remote" | "Hybrid" | "On-site";
  location?: string;
  eligibility?: string;
  requiredSkills?: string[];
  deadline?: string;
  sourceType: OpportunitySourceType;
  sourceLabel: string;
  externalUrl?: string;
  sampleNotice?: string;
  portalLinks?: PortalLinkItem[];
  summary: string;
}

export interface TrustedPortal {
  id: string;
  name: string;
  organization: string;
  url: string;
  description: string;
  scope: string;
  recommendedCategories?: string[];
}

export type ApplicationStatus =
  | "Preparing"
  | "Applied"
  | "Interviewing"
  | "Offer / Accepted"
  | "Archived";

export interface ApplicationRecord {
  opportunityId: string;
  status: ApplicationStatus;
  notes: string;
  appliedDate?: string;
  updatedAt: string;
}

export interface ClarifyingQuestion {
  id: string;
  question: string;
  placeholder: string;
  suggestedOptions: string[];
}

export interface ClarifyResponse {
  introNote: string;
  questions: ClarifyingQuestion[];
}

export interface QuestionAnswer {
  question: string;
  answer: string;
}

export interface SkillResource {
  title: string;
  provider: string;
  url: string;
  format: string;
}

export interface MissingSkillItem {
  skill: string;
  priority: "Essential" | "Recommended" | string;
  whyItMatters: string;
  estimatedHours: number;
  learningActivities?: string[];
  resources: SkillResource[];
}

export interface SkillGapAnalysis {
  targetRole: string;
  branchUsed?: string;
  readinessSummary: string;
  matchedSkills: Array<{
    skill: string;
    relevance: string;
  }>;
  missingSkills: MissingSkillItem[];
  recommendedSkills?: string[];
  readinessSuggestions?: string[];
  nextSteps?: string[];
  relevantCategories?: string[];
  recommendedPortals?: Array<{
    name: string;
    url: string;
    description: string;
  }>;
  projectIdeas: Array<{
    title: string;
    description: string;
    skillsPracticed: string[];
  }>;
  disclaimer: string;
  generatedAt: string;
  isFallback?: boolean;
  fallbackNotice?: string;
}

export interface RoadmapActivityBlock {
  label: string;
  minutes: number;
  task: string;
}

export interface RecommendedTeluguLesson {
  channelId?: string;
  channelName: string;
  channelUrl: string;
  lessonTitle: string;
  searchUrl: string;
  verifiedVideoUrl?: string;
  verifiedPlaylistUrl?: string;
  hasVerifiedLink: boolean;
  availabilityNote: string;
}

export interface RoadmapDayTask {
  day: number;
  title: string;
  action: string;
  measurableOutcome: string;
  estimatedMinutes: number;
  category: string;
  learningObjectives?: string[];
  importantConcepts?: string[];
  practicalExercise?: string;
  recommendedLesson?: RecommendedTeluguLesson;
  timeBreakdown?: RoadmapActivityBlock[];
}

export interface RoadmapWeek {
  weekNumber: number;
  theme: string;
  measurableGoal: string;
  focusSkills: string[];
  days: RoadmapDayTask[];
}

export interface CareerRoadmap {
  title: string;
  targetRole: string;
  overview: string;
  dailyMinutes?: number;
  totalDays?: number;
  totalPlannedHours?: number;
  weeks: RoadmapWeek[];
  disclaimer: string;
  generatedAt: string;
  isFallback?: boolean;
  fallbackNotice?: string;
}

export interface GuidanceResponse {
  summaryAnswer: string;
  skillRecommendations: Array<{
    skill: string;
    priority: string;
    reason: string;
  }>;
  actionSteps: Array<{
    stepTitle: string;
    detail: string;
  }>;
  followUpQuestions: string[];
  disclaimer: string;
}

export interface FocusTask {
  id: string;
  title: string;
  category: "Skill" | "Project" | "Application" | "Interview Prep";
  estimatedMinutes: number;
  completed: boolean;
  source: "custom" | "roadmap";
  roadmapDay?: number;
}

// === Telugu Video Learning & Practice Test Types ===

export interface TeluguChannel {
  id: string;
  name: string;
  handle: string;
  url: string;
  focus: string;
  attributionNote: string;
}

export interface VideoTopicLesson {
  id: string;
  categoryId: string;
  topic: string;
  summary: string;
  learningObjectives: string[];
  importantConcepts: string[];
  practicalExercise: string;
  channelId?: string;
  channelName?: string;
  channelUrl?: string;
  verifiedVideoUrl?: string;
  verifiedPlaylistUrl?: string;
  youtubeSearchUrl: string;
  hasVerifiedTeluguVideo: boolean;
  availabilityNote: string;
  isCustom?: boolean;
}

export interface BranchVideoCategory {
  id: string;
  title: string;
  codeLabel: string;
  matchedBranches: string[];
  description: string;
  topics: VideoTopicLesson[];
}

export interface CustomLearningCategory {
  id: string;
  title: string;
  topics: VideoTopicLesson[];
}

// === English Video Classes Types ===

export type EnglishLevel = "Beginner" | "Intermediate" | "Advanced";
export type EnglishSkillCategory =
  | "Speaking"
  | "Grammar"
  | "Vocabulary"
  | "Pronunciation"
  | "Listening";

export interface EnglishChannel {
  id: string;
  name: string;
  handle: string;
  url: string;
  description: string;
  levels: EnglishLevel[];
  skills: EnglishSkillCategory[];
}

export interface EnglishLessonTopic {
  id: string;
  title: string;
  level: EnglishLevel;
  skill: EnglishSkillCategory;
  channelId: string;
  channelName: string;
  channelUrl: string;
  youtubeSearchUrl: string;
  summary: string;
  practiceTip: string;
}

// === AI Query Solver & Personal Workspace Types ===

export interface AiChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export interface AiQuerySolverResponse {
  answerMarkdown: string;
  suggestedTitle: string;
  followUpQuestions: string[];
}

export interface AiConversation {
  id: string;
  uid: string;
  title: string;
  messages: AiChatMessage[];
  createdAtMs: number;
  updatedAtMs: number;
}

export type ProjectStatus = "Planned" | "In Progress" | "Completed";

export interface StudentProject {
  id: string;
  uid: string;
  title: string;
  description: string;
  techStack: string[];
  status: ProjectStatus;
  branch?: string;
  repoUrl?: string;
  demoUrl?: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface SavedRoadmapRecord {
  id: string;
  uid: string;
  title: string;
  targetRole: string;
  branch: string;
  roadmapData: CareerRoadmap;
  completedDays: number[];
  isActive: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export type ActivityEventType =
  | "auth"
  | "profile"
  | "query"
  | "project"
  | "roadmap"
  | "test"
  | "lesson"
  | "opportunity";

export interface WorkspaceActivity {
  id: string;
  uid: string;
  type: ActivityEventType;
  title: string;
  detail: string;
  createdAtMs: number;
}

export type TestDifficulty = "Beginner" | "Intermediate" | "Advanced";
export type PracticeTestType =
  | "daily"
  | "topic"
  | "branch"
  | "weekly"
  | "monthly"
  | "coding"
  | "numerical";

export interface PracticeQuestion {
  id: string;
  questionType: "mcq" | "coding" | "numerical";
  prompt: string;
  options?: string[];
  correctAnswerIndex?: number;
  expectedNumericAnswer?: string;
  starterCode?: string;
  testCases?: Array<{
    input: string;
    expectedOutput: string;
  }>;
  expectedKeywords?: string[];
  sampleSolution?: string;
  explanation: string;
}

export interface PracticeTestSet {
  id: string;
  title: string;
  topic: string;
  branch: string;
  testType: PracticeTestType;
  difficulty: TestDifficulty;
  roadmapDay?: number;
  weekNumber?: number;
  questions: PracticeQuestion[];
  generatedBy?: "gemini" | "curated";
  disclaimer?: string;
}

export interface QuestionAttemptAnswer {
  questionId: string;
  prompt: string;
  questionType: PracticeQuestion["questionType"];
  selectedOptionIndex?: number;
  textResponse?: string;
  isCorrect: boolean;
  correctDisplay: string;
  explanation: string;
}

export interface TestAttemptRecord {
  id: string;
  testId: string;
  testTitle: string;
  topic: string;
  branch: string;
  testType: PracticeTestType;
  difficulty: TestDifficulty;
  roadmapDay?: number;
  weekNumber?: number;
  score: number;
  totalQuestions: number;
  percentage: number;
  timeTakenSeconds: number;
  completedAt: string;
  answers: QuestionAttemptAnswer[];
  questionsSnapshot: PracticeQuestion[];
}

export interface DayWorkflowProgress {
  day: number;
  step1OpenedRoadmap: boolean;
  step2ReadObjectives: boolean;
  step3WatchedVideo: boolean;
  step4ReviewedConcepts: boolean;
  step5CompletedExercise: boolean;
  step6TookTest: boolean;
  step7ViewedResults: boolean;
  step8MarkedCompleted: boolean;
  updatedAt: string;
}

// === Notification System ===

export type NotificationType =
  | "opportunity"
  | "internship"
  | "pdf_available"
  | "learning_reminder"
  | "roadmap_update"
  | "account";

export interface AppNotification {
  id: string;
  uid: string;
  category: NotificationType;
  title: string;
  message: string;
  read: boolean;
  targetPage?: NavPage;
  createdAtMs: number;
  updatedAtMs: number;
}

// === Course PDF Library & Requests ===

export type CoursePdfMaterialCategory =
  | "Complete subject notes"
  | "Module-wise notes"
  | "Unit-wise PDFs"
  | "Important questions"
  | "Previous question papers"
  | "Model question papers"
  | "2-mark questions and answers"
  | "10-mark questions and answers"
  | "Programming examples"
  | "Laboratory manuals"
  | "Practical records"
  | "Assignments"
  | "Practice exercises"
  | "Revision notes"
  | "Syllabus documents";

export type CoursePdfMaterialType =
  | CoursePdfMaterialCategory
  | "Subject-wise Notes"
  | "Unit-wise Study Materials"
  | "Lab Manuals";

export interface PdfBranchRecord {
  id: string;
  name: string;
  shortLabel: string;
  description: string;
  createdByUid: string;
  isActive: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface PdfSubjectRecord {
  id: string;
  name: string;
  code?: string;
  branch: string;
  semester: string;
  regulation?: string;
  createdByUid: string;
  isActive: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface PdfSemesterRecord {
  id: string;
  name: string;
  academicYear: string;
  order: number;
  createdByUid: string;
  isActive: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export type PdfLibraryRole = "admin" | "student";

export interface UserPdfRoleInfo {
  role: PdfLibraryRole;
  isAdmin: boolean;
  verifiedBy: "backend-token" | "firestore-admin-doc" | "designated-account";
}

export interface CoursePdfResource {
  id: string;
  uploaderUid: string;
  uploaderName: string;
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
  fileName: string;
  storagePath: string;
  downloadUrl: string;
  sizeBytes: number;
  isAvailable: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export type PdfRequestStatus = "Requested" | "Under Review" | "Available";

export interface CoursePdfRequest {
  id: string;
  uid: string;
  studentName?: string;
  branch: string;
  regulation?: string;
  academicYear?: string;
  courseName: string;
  subjectName: string;
  semester: string;
  moduleUnit?: string;
  materialType: CoursePdfMaterialType;
  description: string;
  status: PdfRequestStatus;
  adminNote?: string;
  fulfilledPdfId?: string;
  fulfilledPdfTitle?: string;
  createdAtMs: number;
  updatedAtMs: number;
}

// === Global Search ===

export type GlobalSearchCategory =
  | "Jobs & Internships"
  | "Companies"
  | "Skills"
  | "Courses & Video Classes"
  | "Course PDFs"
  | "Learning Resources";

export interface GlobalSearchResultItem {
  id: string;
  category: GlobalSearchCategory;
  title: string;
  subtitle: string;
  badge?: string;
  targetPage: NavPage;
  searchQuery?: string;
  opportunityCategory?: string;
  videoTopic?: string;
  externalUrl?: string;
}
