import React, { useEffect, useRef, useState } from "react";
import {
  BriefcaseBusiness,
  ChevronDown,
  ClipboardCheck,
  Compass,
  FileText,
  Focus,
  FolderGit2,
  GraduationCap,
  Languages,
  LayoutDashboard,
  Loader2,
  LogOut,
  Map,
  Menu,
  MessagesSquare,
  Moon,
  Rocket,
  Sparkles,
  Sun,
  Target,
  UserCheck,
  UserCircle2,
  X,
  Youtube,
} from "lucide-react";
import { AiQuerySolverPage } from "./components/AiQuerySolverPage";
import { ProtectedRoute } from "./components/AuthPages";
import { CareerProfilePage } from "./components/CareerProfilePage";
import { CoursePdfLibraryPage } from "./components/CoursePdfLibraryPage";
import { EnglishVideoClassesPage } from "./components/EnglishVideoClassesPage";
import { FocusModePage } from "./components/FocusModePage";
import { GlobalSearchBar } from "./components/GlobalSearchBar";
import { HomeDashboard } from "./components/HomeDashboard";
import { MyConversationsPage } from "./components/MyConversationsPage";
import { MyProfileWorkspacePage } from "./components/MyProfileWorkspacePage";
import { MyProjectsPage } from "./components/MyProjectsPage";
import { NotificationBell } from "./components/NotificationBell";
import { OpportunityFinderPage } from "./components/OpportunityFinderPage";
import {
  type PracticeTestLaunchRequest,
  PracticeTestsPage,
} from "./components/PracticeTestsPage";
import { RoadmapPage } from "./components/RoadmapPage";
import { SkillGapPage } from "./components/SkillGapPage";
import { VideoLearningPage } from "./components/VideoLearningPage";
import { useAuth } from "./context/AuthContext";
import { isPdfDocumentAccessible } from "./data/pdfLibrary";
import { useCareerStore } from "./hooks/useCareerStore";
import type {
  AuthView,
  GlobalSearchResultItem,
  NavPage,
  PracticeTestType,
  TestDifficulty,
} from "./types";

interface NavItemConfig {
  id: NavPage;
  label: string;
  section: "primary" | "tools";
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
}

const NAV_ITEMS: NavItemConfig[] = [
  { id: "dashboard", label: "Dashboard", section: "primary", icon: LayoutDashboard, iconColor: "text-sky-300" },
  { id: "opportunities", label: "Opportunity Finder", section: "primary", icon: BriefcaseBusiness, iconColor: "text-blue-300" },
  { id: "internships", label: "Internships", section: "primary", icon: GraduationCap, iconColor: "text-emerald-300" },
  { id: "skill-gap", label: "Skill Gap Analyzer", section: "primary", icon: Target, iconColor: "text-violet-300" },
  { id: "roadmap", label: "30-Day Roadmap", section: "primary", icon: Map, iconColor: "text-amber-300" },
  { id: "english-learning", label: "English Video Classes", section: "primary", icon: Languages, iconColor: "text-pink-300" },
  { id: "ai-query-solver", label: "AI Query Solver", section: "primary", icon: Sparkles, iconColor: "text-cyan-300" },
  { id: "conversations", label: "My Conversations", section: "primary", icon: MessagesSquare, iconColor: "text-indigo-300" },
  { id: "projects", label: "My Projects", section: "primary", icon: FolderGit2, iconColor: "text-teal-300" },
  { id: "my-profile", label: "My Profile", section: "primary", icon: UserCircle2, iconColor: "text-amber-200" },
  { id: "profile", label: "Career Profile", section: "tools", icon: UserCheck, iconColor: "text-sky-300" },
  { id: "video-learning", label: "Telugu Video Classes", section: "tools", icon: Youtube, iconColor: "text-rose-300" },
  { id: "pdf-library", label: "Course PDF Library", section: "tools", icon: FileText, iconColor: "text-orange-300" },
  { id: "practice-tests", label: "My Practice Tests", section: "tools", icon: ClipboardCheck, iconColor: "text-emerald-300" },
  { id: "focus", label: "Focus Mode", section: "tools", icon: Focus, iconColor: "text-cyan-300" },
];

const AUTH_PATH_MAP: Record<string, AuthView> = {
  "/signin": "signin",
  "/login": "signin",
  "/signup": "signup",
  "/register": "register",
  "/forgot-password": "forgot-password",
};

const PAGE_PATH_MAP: Record<string, NavPage> = {
  "/": "dashboard",
  "/dashboard": "dashboard",
  "/profile": "profile",
  "/my-profile": "my-profile",
  "/opportunities": "opportunities",
  "/internships": "internships",
  "/skill-gap": "skill-gap",
  "/roadmap": "roadmap",
  "/telugu-classes": "video-learning",
  "/english-classes": "english-learning",
  "/course-pdfs": "pdf-library",
  "/ai-query-solver": "ai-query-solver",
  "/my-conversations": "conversations",
  "/my-projects": "projects",
  "/practice-tests": "practice-tests",
  "/focus": "focus",
};

function getInitialAuthView(): AuthView {
  if (typeof window === "undefined") return "signin";
  return AUTH_PATH_MAP[window.location.pathname.toLowerCase()] ?? "signin";
}

function getInitialNavPage(): NavPage {
  if (typeof window === "undefined") return "dashboard";
  return PAGE_PATH_MAP[window.location.pathname.toLowerCase()] ?? "dashboard";
}

export default function App() {
  const { user, displayName, updateAccountDisplayName, logout } = useAuth();

  const [authView, setAuthView] = useState<AuthView>(getInitialAuthView);
  const [activePage, setActivePage] = useState<NavPage>(getInitialNavPage);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [selectedOpportunityCategory, setSelectedOpportunityCategory] = useState<string | null>(
    null
  );
  const [initialOpportunitySearch, setInitialOpportunitySearch] = useState<string | null>(null);
  const [initialPdfSearch, setInitialPdfSearch] = useState<string | null>(null);
  const [initialVideoTopic, setInitialVideoTopic] = useState<string | null>(null);
  const [focusedRoadmapDay, setFocusedRoadmapDay] = useState<number | null>(null);
  const [practiceTestLaunch, setPracticeTestLaunch] =
    useState<PracticeTestLaunchRequest | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [zenMode, setZenMode] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [themeMode, setThemeMode] = useState<"light" | "dark">(() => {
    if (typeof window === "undefined") return "light";
    return window.localStorage.getItem("careercompass_theme") === "dark" ? "dark" : "light";
  });
  const accountMenuRef = useRef<HTMLDivElement>(null);

  const {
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
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    deleteUserNotification,
    scheduleStudyReminder,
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
  } = useCareerStore(
    user
      ? {
          uid: user.uid,
          fullName: displayName,
          email: user.email || "student@careercompass.local",
          emailVerified: user.emailVerified,
        }
      : null
  );

  const currentNavItem = NAV_ITEMS.find((n) => n.id === activePage) ?? NAV_ITEMS[0];

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname.toLowerCase();
      if (AUTH_PATH_MAP[path]) {
        setAuthView(AUTH_PATH_MAP[path]);
      } else if (PAGE_PATH_MAP[path]) {
        setActivePage(PAGE_PATH_MAP[path]);
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [accountMenuOpen]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.classList.toggle("dark", themeMode === "dark");
    try {
      window.localStorage.setItem("careercompass_theme", themeMode);
    } catch {
      // Ignore storage quota errors
    }
  }, [themeMode]);

  const toggleThemeMode = () => {
    setThemeMode((prev) => (prev === "light" ? "dark" : "light"));
  };

  const handleChangeAuthView = (view: AuthView) => {
    setAuthView(view);
    if (typeof window !== "undefined") {
      const nextPath =
        view === "signup"
          ? "/signup"
          : view === "register"
          ? "/register"
          : view === "forgot-password"
          ? "/forgot-password"
          : "/signin";
      window.history.pushState({}, "", nextPath);
    }
  };

  const handleNavigate = (page: NavPage) => {
    setActivePage(page);
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    if (page !== "focus") {
      setZenMode(false);
    }
    if (typeof window !== "undefined") {
      const reverseMap: Record<NavPage, string> = {
        dashboard: "/dashboard",
        profile: "/profile",
        "my-profile": "/my-profile",
        opportunities: "/opportunities",
        internships: "/internships",
        "skill-gap": "/skill-gap",
        roadmap: "/roadmap",
        "video-learning": "/telugu-classes",
        "english-learning": "/english-classes",
        "pdf-library": "/course-pdfs",
        "ai-query-solver": "/ai-query-solver",
        conversations: "/my-conversations",
        projects: "/my-projects",
        "practice-tests": "/practice-tests",
        focus: "/focus",
      };
      window.history.pushState({}, "", reverseMap[page] || "/dashboard");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleGlobalSearchSelect = (item: GlobalSearchResultItem) => {
    if (item.targetPage === "opportunities") {
      setSelectedOpportunityCategory(item.opportunityCategory ?? null);
      setInitialOpportunitySearch(item.searchQuery ?? null);
    } else if (item.targetPage === "video-learning" && item.videoTopic) {
      setInitialVideoTopic(item.videoTopic);
    } else if (item.targetPage === "pdf-library" && item.searchQuery) {
      setInitialPdfSearch(item.searchQuery);
    }
    handleNavigate(item.targetPage);
  };

  const handleOpenOpportunitiesCategory = (category?: string) => {
    setSelectedOpportunityCategory(category ?? null);
    handleNavigate("opportunities");
  };

  const handleOpenVideoTopic = (topic?: string) => {
    setInitialVideoTopic(topic ?? null);
    handleNavigate("video-learning");
  };

  const handleOpenRoadmapDayWorkflow = (day: number) => {
    setFocusedRoadmapDay(day);
    handleNavigate("roadmap");
  };

  const handleLaunchPracticeTest = (params: {
    topic: string;
    branch: string;
    testType?: PracticeTestType;
    difficulty?: TestDifficulty;
    roadmapDay?: number;
    weekNumber?: number;
    reviewAttemptId?: string;
  }) => {
    setPracticeTestLaunch({
      ...params,
      nonce: Date.now(),
    });
    handleNavigate("practice-tests");
  };

  const handleContinueConversation = (conversationId: string) => {
    setActiveConversationId(conversationId);
    handleNavigate("ai-query-solver");
  };

  const handleNewConversation = () => {
    setActiveConversationId(null);
    handleNavigate("ai-query-solver");
  };

  const handleLogout = async () => {
    setActiveConversationId(null);
    await logout();
    handleChangeAuthView("signin");
  };

  const handleOpenOpportunityDetail = (params: {
    searchQuery?: string;
    category?: string;
    pageMode?: "opportunities" | "internships";
  }) => {
    setSelectedOpportunityCategory(params.category ?? null);
    setInitialOpportunitySearch(params.searchQuery ?? null);
    handleNavigate(params.pageMode ?? "opportunities");
  };

  const renderNavGroups = (onSelect: (p: NavPage) => void) => {
    const groups: Array<{ key: NavItemConfig["section"]; heading: string }> = [
      { key: "primary", heading: "Core Modules" },
      { key: "tools", heading: "More Tools & Prep" },
    ];
    return groups.map((group) => (
      <div key={group.key} className="space-y-1">
        <p className="px-3.5 pt-3.5 pb-1 text-[10px] font-bold uppercase tracking-widest text-blue-200/55">
          {group.heading}
        </p>
        {NAV_ITEMS.filter((item) => item.section === group.key).map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={active ? "page" : undefined}
              onClick={() => onSelect(item.id)}
              className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium transition-all whitespace-nowrap cursor-pointer ${
                active
                  ? "bg-[#155EEF] text-white shadow-sm"
                  : "text-blue-100/90 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? "text-white" : item.iconColor}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>
    ));
  };

  const renderSidebarFooter = () => (
    <div className="p-3.5 border-t border-white/10 space-y-2.5">
      <button
        type="button"
        onClick={() => handleNavigate("roadmap")}
        className="w-full rounded-xl border border-white/15 bg-[#09265E] p-3 text-left hover:bg-[#10347A] transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#155EEF]/35 text-amber-300 shrink-0">
            <Rocket className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-white leading-snug">
              Dream Big... Achieve More!
            </p>
            <p className="text-[11px] text-blue-200/80 tabular-nums mt-0.5">
              {completedDays.length}/30 Roadmap Days
            </p>
          </div>
        </div>
      </button>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={toggleThemeMode}
          aria-pressed={themeMode === "light"}
          className="flex-1 inline-flex items-center justify-between rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white hover:bg-white/15 transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            {themeMode === "light" ? (
              <Sun className="w-3.5 h-3.5 text-amber-300" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-sky-300" />
            )}
            <span>{themeMode === "light" ? "Light Mode" : "Dark Mode"}</span>
          </span>
          <span
            aria-hidden="true"
            className={`inline-flex h-4 w-7 items-center rounded-full p-0.5 transition-colors ${
              themeMode === "light" ? "bg-[#155EEF] justify-end" : "bg-slate-600 justify-start"
            }`}
          >
            <span className="h-3 w-3 rounded-full bg-white" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => void handleLogout()}
          title="Sign Out"
          aria-label="Sign Out"
          className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/5 p-2 text-slate-200 hover:bg-rose-500/20 hover:text-rose-200 transition-colors cursor-pointer shrink-0"
        >
          <LogOut className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );

  const cleanProfileName = profile.displayName?.trim() || "";
  const cleanAuthName = user?.displayName?.trim() || displayName?.trim() || "";
  const studentDisplayName =
    (cleanProfileName && cleanProfileName !== "Student" ? cleanProfileName : "") ||
    (cleanAuthName && cleanAuthName !== "Student" ? cleanAuthName : "") ||
    "Student";
  const studentFirstLetter = studentDisplayName.charAt(0).toUpperCase() || "S";

  return (
    <ProtectedRoute authView={authView} onChangeAuthView={handleChangeAuthView}>
      <div className="min-h-screen bg-[#F5F8FF] dark:bg-slate-950 text-[#101B3C] dark:text-slate-100 flex">
        {/* Fixed Navy-Blue Desktop Sidebar (#071F50) */}
        {!zenMode && (
          <aside className="hidden md:flex md:flex-col md:w-60 lg:w-64 md:shrink-0 md:sticky md:top-0 md:h-screen bg-[#071F50] text-white border-r border-[#09265E]">
            <div className="px-5 py-4 border-b border-white/10">
              <button
                type="button"
                onClick={() => handleNavigate("dashboard")}
                className="flex items-center gap-2.5 text-left cursor-pointer"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#155EEF] text-white shadow-sm shrink-0">
                  <Compass className="w-5 h-5" />
                </span>
                <div>
                  <span className="font-display text-base font-bold tracking-tight text-white block whitespace-nowrap">
                    CareerCompass AI
                  </span>
                  <span className="text-[11px] text-blue-200/80 block whitespace-nowrap">
                    Learn • Practice • Grow
                  </span>
                </div>
              </button>
            </div>

            <nav aria-label="Primary navigation" className="flex-1 px-3 py-2 overflow-y-auto">
              {renderNavGroups(handleNavigate)}
            </nav>

            {renderSidebarFooter()}
          </aside>
        )}

        {/* Navy-Blue Mobile Navigation Drawer */}
        {mobileMenuOpen && !zenMode && (
          <div
            className="fixed inset-0 z-50 md:hidden flex"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
          >
            <div
              className="fixed inset-0 bg-[#071F50]/60 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative w-72 max-w-[85vw] bg-[#071F50] text-white h-full flex flex-col border-r border-[#09265E] z-10">
              <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#155EEF] text-white">
                    <Compass className="w-4 h-4" />
                  </span>
                  <div>
                    <span className="font-display text-base font-bold text-white block">
                      CareerCompass AI
                    </span>
                    <span className="text-[10px] text-blue-200/80 block">
                      Learn • Practice • Grow
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav aria-label="Mobile navigation" className="flex-1 px-3 py-2 overflow-y-auto">
                {renderNavGroups(handleNavigate)}
              </nav>
              {renderSidebarFooter()}
            </aside>
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {!zenMode && (
            <header className="sticky top-0 z-30 bg-white dark:bg-slate-900 border-b border-slate-200/90 dark:border-slate-800 px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Open navigation menu"
                  className="md:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-[#101B3C] dark:text-slate-100 hover:bg-[#EAF3FF] hover:text-[#155EEF] cursor-pointer shrink-0"
                >
                  <Menu className="w-4 h-4" />
                </button>
                <div className="hidden xl:flex items-center gap-2 text-xs sm:text-sm min-w-0">
                  <span className="font-semibold text-[#101B3C] dark:text-white whitespace-nowrap">
                    CareerCompass AI
                  </span>
                  <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                    /
                  </span>
                  <span className="font-medium text-[#155EEF] dark:text-blue-400 truncate">
                    {currentNavItem.label}
                  </span>
                </div>
              </div>

              {/* Functional Global Search Bar */}
              <GlobalSearchBar
                coursePdfs={coursePdfs}
                onSelectResult={handleGlobalSearchSelect}
                onNavigate={handleNavigate}
              />

              {/* Right Controls: Notification Bell, Greeting + Circular Student Avatar Dropdown */}
              <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                <NotificationBell
                  notifications={notifications}
                  onMarkRead={markNotificationRead}
                  onMarkAllRead={markAllNotificationsRead}
                  onDelete={deleteUserNotification}
                  onNavigate={handleNavigate}
                  onScheduleStudyReminder={scheduleStudyReminder}
                  defaultReminderTopic={`${profile.targetRole} · 4 hrs/day Study Plan`}
                />

                {activePage === "focus" && (
                  <button
                    type="button"
                    onClick={() => setZenMode(true)}
                    className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-[#155EEF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1049C7] shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Focus className="w-3.5 h-3.5" />
                    <span>Zen View</span>
                  </button>
                )}

                {/* Student Profile Dropdown with Circular Avatar & Greeting */}
                <div ref={accountMenuRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setAccountMenuOpen((prev) => !prev)}
                    aria-expanded={accountMenuOpen}
                    aria-label="Open student account menu"
                    className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-slate-700 bg-[#F5F8FF] dark:bg-slate-800 pl-1.5 pr-2.5 sm:pr-3 py-1 text-xs font-semibold text-[#101B3C] dark:text-slate-100 hover:bg-[#EAF3FF] hover:border-blue-200 transition-colors cursor-pointer max-w-[240px] sm:max-w-[280px] lg:max-w-[320px]"
                  >
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#155EEF] text-white text-xs font-bold shrink-0">
                      {studentFirstLetter}
                    </span>
                    <span className="hidden sm:inline truncate">
                      Welcome back, {studentDisplayName}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                  </button>

                  {accountMenuOpen && (
                    <div
                      role="menu"
                      className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl z-50 py-2 overflow-hidden"
                    >
                      <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800">
                        <p className="text-xs font-bold text-[#101B3C] dark:text-white truncate">
                          Welcome back, {studentDisplayName}
                        </p>
                        <p className="text-[11px] text-[#64748B] dark:text-slate-400 truncate mt-0.5">
                          {profile.branch}
                        </p>
                      </div>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleNavigate("my-profile")}
                        className="w-full px-4 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-[#EAF3FF] dark:hover:bg-slate-800 hover:text-[#155EEF] flex items-center gap-2 cursor-pointer"
                      >
                        <UserCircle2 className="w-3.5 h-3.5" />
                        <span>My Profile &amp; Progress</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleNavigate("profile")}
                        className="w-full px-4 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-[#EAF3FF] dark:hover:bg-slate-800 hover:text-[#155EEF] flex items-center gap-2 cursor-pointer"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Career Profile Settings</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleNavigate("pdf-library")}
                        className="w-full px-4 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-[#EAF3FF] dark:hover:bg-slate-800 hover:text-[#155EEF] flex items-center gap-2 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Course PDF Library</span>
                      </button>
                      <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => void handleLogout()}
                        className="w-full px-4 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </header>
          )}

          <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8 max-w-[1320px] w-full mx-auto">
            {workspaceError && (
              <div
                role="alert"
                className="mb-6 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-900"
              >
                Workspace sync warning: {workspaceError}
              </div>
            )}

            {workspaceLoading ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-12 shadow-sm flex flex-col items-center justify-center gap-3 text-slate-600">
                <Loader2 className="w-7 h-7 animate-spin text-blue-600" />
                <p className="text-sm font-medium">
                  Loading {studentDisplayName}&apos;s personal workspace...
                </p>
              </div>
            ) : (
              <>
                {activePage === "dashboard" && (
                  <HomeDashboard
                    profile={profile}
                    savedOpportunityIds={savedOpportunityIds}
                    applications={applications}
                    skillGap={skillGap}
                    roadmap={roadmap}
                    completedDays={completedDays}
                    focusTasks={focusTasks}
                    completedLessons={completedLessons}
                    testHistory={testHistory}
                    conversationsCount={conversations.length}
                    projectsCount={projects.length}
                    coursePdfsCount={coursePdfs.filter(isPdfDocumentAccessible).length}
                    onNavigate={handleNavigate}
                    onOpenOpportunityDetail={handleOpenOpportunityDetail}
                    onToggleFocusTask={toggleFocusTask}
                    onUpdateRoleAndSkills={updateRoleAndSkills}
                    onAddFocusTask={addFocusTask}
                    onOpenVideoTopic={handleOpenVideoTopic}
                    onOpenRoadmapDayWorkflow={handleOpenRoadmapDayWorkflow}
                    onStartPracticeTest={handleLaunchPracticeTest}
                  />
                )}

                {activePage === "profile" && (
                  <CareerProfilePage
                    profile={profile}
                    onSaveProfile={setProfile}
                    onResetProfile={resetProfileToSample}
                    onNavigate={handleNavigate}
                  />
                )}

                {activePage === "my-profile" && (
                  <MyProfileWorkspacePage
                    accountName={studentDisplayName}
                    accountEmail={user?.email || ""}
                    accountUid={user?.uid || ""}
                    profile={profile}
                    conversations={conversations}
                    projects={projects}
                    savedRoadmaps={savedRoadmaps}
                    completedLessons={completedLessons}
                    completedDays={completedDays}
                    testHistory={testHistory}
                    activities={activities}
                    onUpdateAccountName={updateAccountDisplayName}
                    onUpdateProfile={setProfile}
                    onActivateRoadmap={activateRoadmapRecord}
                    onDeleteRoadmap={deleteRoadmapRecord}
                    onNavigate={handleNavigate}
                    onLogout={handleLogout}
                  />
                )}

                {(activePage === "opportunities" || activePage === "internships") && (
                  <OpportunityFinderPage
                    profile={profile}
                    savedOpportunityIds={savedOpportunityIds}
                    applications={applications}
                    pageMode={activePage === "internships" ? "internships" : "all"}
                    initialCategoryFilter={selectedOpportunityCategory}
                    initialSearchQuery={initialOpportunitySearch}
                    onClearInitialCategory={() => setSelectedOpportunityCategory(null)}
                    onClearInitialSearch={() => setInitialOpportunitySearch(null)}
                    onToggleSave={toggleSaveOpportunity}
                    onUpsertApplication={upsertApplication}
                    onRemoveApplication={removeApplication}
                  />
                )}

                {activePage === "skill-gap" && (
                  <SkillGapPage
                    profile={profile}
                    skillGap={skillGap}
                    onSaveSkillGap={setSkillGap}
                    onAddSkillToProfile={addSkillToProfile}
                    onUpdateRoleAndSkills={updateRoleAndSkills}
                    onNavigate={handleNavigate}
                    onOpenOpportunitiesCategory={handleOpenOpportunitiesCategory}
                  />
                )}

                {activePage === "roadmap" && (
                  <RoadmapPage
                    profile={profile}
                    skillGap={skillGap}
                    roadmap={roadmap}
                    completedDays={completedDays}
                    focusTasks={focusTasks}
                    dayWorkflows={dayWorkflows}
                    initialFocusDay={focusedRoadmapDay}
                    onClearInitialFocusDay={() => setFocusedRoadmapDay(null)}
                    onSaveRoadmap={saveNewRoadmap}
                    onToggleDay={toggleRoadmapDay}
                    onUpdateDayWorkflowStep={updateDayWorkflowStep}
                    onSendDayToFocus={importRoadmapDayToFocus}
                    onUpdateRoleAndSkills={updateRoleAndSkills}
                    onNavigate={handleNavigate}
                    onStartDayPracticeTest={handleLaunchPracticeTest}
                    onScheduleStudyReminder={scheduleStudyReminder}
                  />
                )}

                {activePage === "video-learning" && (
                  <VideoLearningPage
                    profile={profile}
                    completedLessons={completedLessons}
                    customCategories={customLearningCategories}
                    customTopicLinks={customTopicLinks}
                    initialTopicFilter={initialVideoTopic}
                    onClearInitialTopicFilter={() => setInitialVideoTopic(null)}
                    onToggleLessonCompleted={toggleLessonCompleted}
                    onSetCustomTopicLink={setCustomLinkForTopic}
                    onAddCustomCategory={addCustomLearningCategory}
                    onAddCustomTopic={addCustomTopicToCategory}
                    onRemoveCustomCategory={removeCustomCategory}
                    onStartPracticeTest={handleLaunchPracticeTest}
                  />
                )}

                {activePage === "english-learning" && (
                  <EnglishVideoClassesPage
                    completedLessons={completedLessons}
                    onToggleLessonCompleted={toggleLessonCompleted}
                  />
                )}

                {activePage === "pdf-library" && (
                  <CoursePdfLibraryPage
                    currentUid={user?.uid || ""}
                    isAdmin={isPdfAdmin}
                    roleInfo={pdfRoleInfo}
                    profile={profile}
                    coursePdfs={coursePdfs}
                    customBranches={pdfBranches}
                    managedSubjects={pdfSubjects}
                    managedSemesters={pdfSemesters}
                    savedMaterialIds={savedMaterialIds}
                    pdfRequests={pdfRequests}
                    initialSearch={initialPdfSearch}
                    onClearInitialSearch={() => setInitialPdfSearch(null)}
                    onToggleSaveMaterial={toggleSaveMaterial}
                    onUploadPdf={uploadCoursePdf}
                    onEditPdf={editCoursePdf}
                    onTogglePublishPdf={toggleCoursePdfPublished}
                    onDeletePdf={removeCoursePdf}
                    onAddBranch={addPdfBranch}
                    onEditBranch={editPdfBranch}
                    onDeleteBranch={removePdfBranch}
                    onAddSubject={addPdfSubject}
                    onEditSubject={editPdfSubject}
                    onDeleteSubject={removePdfSubject}
                    onAddSemester={addPdfSemester}
                    onEditSemester={editPdfSemester}
                    onDeleteSemester={removePdfSemester}
                    onSubmitPdfRequest={requestCoursePdf}
                    onUpdatePdfRequestStatus={setCoursePdfRequestStatus}
                    onDeletePdfRequest={removePdfRequest}
                  />
                )}

                {activePage === "ai-query-solver" && (
                  <AiQuerySolverPage
                    profile={profile}
                    conversations={conversations}
                    activeConversationId={activeConversationId}
                    onSelectConversation={setActiveConversationId}
                    onSaveConversation={saveAiConversation}
                    onNavigate={handleNavigate}
                  />
                )}

                {activePage === "conversations" && (
                  <MyConversationsPage
                    conversations={conversations}
                    onContinueConversation={handleContinueConversation}
                    onNewConversation={handleNewConversation}
                    onRenameConversation={renameAiConversation}
                    onDeleteConversation={deleteAiConversation}
                    onNavigate={handleNavigate}
                  />
                )}

                {activePage === "projects" && (
                  <MyProjectsPage
                    profile={profile}
                    projects={projects}
                    onSaveProject={upsertStudentProject}
                    onDeleteProject={deleteStudentProject}
                  />
                )}

                {activePage === "practice-tests" && (
                  <PracticeTestsPage
                    profile={profile}
                    testHistory={testHistory}
                    launchRequest={practiceTestLaunch}
                    onClearLaunchRequest={() => setPracticeTestLaunch(null)}
                    onSubmitAttempt={submitTestAttempt}
                  />
                )}

                {activePage === "focus" && (
                  <FocusModePage
                    tasks={focusTasks}
                    roadmap={roadmap}
                    completedDays={completedDays}
                    zenMode={zenMode}
                    onToggleZenMode={() => setZenMode((z) => !z)}
                    onAddTask={addFocusTask}
                    onImportRoadmapDay={importRoadmapDayToFocus}
                    onToggleTask={toggleFocusTask}
                    onRemoveTask={removeFocusTask}
                  />
                )}
              </>
            )}
          </main>

          {!zenMode && (
            <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 sm:px-8 py-4 text-xs text-[#64748B] dark:text-slate-400 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
              <span>
                CareerCompass AI · Learn • Practice • Grow
              </span>
              <span>
                AI recommendations support career preparation and do not guarantee hiring outcomes.
              </span>
            </footer>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}
