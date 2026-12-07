import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  Award,
  Bookmark,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  Circle,
  Compass,
  ExternalLink,
  FolderGit2,
  GraduationCap,
  Handshake,
  Languages,
  Loader2,
  Map,
  MapPin,
  Play,
  Send,
  Sparkles,
  Target,
  Youtube,
} from "lucide-react";
import { AiErrorFallbackCard } from "./AiErrorFallbackCard";
import { CompanyLogo } from "./CompanyLogo";
import { InlineSkillsEditor } from "./InlineSkillsEditor";
import { LearningPerformanceSection } from "./LearningPerformanceSection";
import { ENGLISH_CHANNELS, ENGLISH_LESSON_TOPICS } from "../data/englishLearning";
import { OPPORTUNITIES } from "../data/opportunities";
import {
  BRANCH_VIDEO_CATEGORIES,
  getVideoCategoryForBranch,
  TELUGU_CHANNELS,
} from "../data/teluguLearning";
import { askCareerGuidance, fetchClarifyingQuestions } from "../services/api";
import type {
  ApplicationRecord,
  CareerProfile,
  CareerRoadmap,
  ClarifyingQuestion,
  FocusTask,
  GuidanceResponse,
  NavPage,
  PracticeTestType,
  QuestionAnswer,
  SkillGapAnalysis,
  TestAttemptRecord,
  TestDifficulty,
} from "../types";

interface HomeDashboardProps {
  profile: CareerProfile;
  savedOpportunityIds: string[];
  applications: Record<string, ApplicationRecord>;
  skillGap: SkillGapAnalysis | null;
  roadmap: CareerRoadmap | null;
  completedDays: number[];
  focusTasks: FocusTask[];
  completedLessons: string[];
  testHistory: TestAttemptRecord[];
  onNavigate: (page: NavPage) => void;
  onOpenOpportunityDetail?: (params: {
    searchQuery?: string;
    category?: string;
    pageMode?: "opportunities" | "internships";
  }) => void;
  onToggleFocusTask: (id: string) => void;
  onUpdateRoleAndSkills: (targetRole: string, skills: string[]) => void;
  onAddFocusTask: (task: Omit<FocusTask, "id" | "completed">) => void;
  onOpenVideoTopic: (topic?: string) => void;
  onOpenRoadmapDayWorkflow: (day: number) => void;
  onStartPracticeTest: (params: {
    topic: string;
    branch: string;
    testType?: PracticeTestType;
    difficulty?: TestDifficulty;
    reviewAttemptId?: string;
  }) => void;
  conversationsCount?: number;
  projectsCount?: number;
  coursePdfsCount?: number;
}

const HERO_ILLUSTRATION_PATH = "/src/assets/images/hero_male_student_1796637390706.jpg";

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  profile,
  savedOpportunityIds,
  applications,
  skillGap,
  roadmap,
  completedDays,
  focusTasks,
  completedLessons,
  testHistory,
  onNavigate,
  onOpenOpportunityDetail,
  onToggleFocusTask,
  onUpdateRoleAndSkills,
  onAddFocusTask,
  onOpenVideoTopic,
  onOpenRoadmapDayWorkflow,
  onStartPracticeTest,
  conversationsCount = 0,
  projectsCount = 0,
  coursePdfsCount = 0,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  // Career Guidance Assistant with Target Role, Existing Skills & Clarifying Step
  const [advisorRole, setAdvisorRole] = useState(profile.targetRole);
  const [advisorSkills, setAdvisorSkills] = useState<string[]>(profile.skills);
  const [advisorPrompt, setAdvisorPrompt] = useState("");
  const [clarifyNote, setClarifyNote] = useState("");
  const [clarifyQuestions, setClarifyQuestions] = useState<ClarifyingQuestion[]>([]);
  const [clarifyAnswers, setClarifyAnswers] = useState<Record<string, string>>({});
  const [guidanceResult, setGuidanceResult] = useState<GuidanceResponse | null>(null);
  const [advisorStage, setAdvisorStage] = useState<
    "idle" | "loading-clarify" | "clarifying" | "loading-guidance" | "done"
  >("idle");
  const [advisorError, setAdvisorError] = useState<unknown>(null);
  const [lastFailedStep, setLastFailedStep] = useState<"clarify" | "guidance" | null>(null);
  const advisorInFlightRef = React.useRef(false);

  React.useEffect(() => {
    setAdvisorRole(profile.targetRole);
    setAdvisorSkills(profile.skills);
  }, [profile.targetRole, profile.skills]);

  const completedFocusCount = focusTasks.filter((t) => t.completed).length;
  const savedOpportunities = OPPORTUNITIES.filter((opp) =>
    savedOpportunityIds.includes(opp.id)
  );
  const branchVideoCategory = getVideoCategoryForBranch(profile.branch);

  // Real Counts for Section D Statistics Cards
  const jobOpportunitiesCount = useMemo(
    () => OPPORTUNITIES.filter((o) => o.category === "Fresher Job").length,
    []
  );
  const internshipOpportunitiesCount = useMemo(
    () => OPPORTUNITIES.filter((o) => o.category === "Internship").length,
    []
  );
  const learningResourcesCount = useMemo(() => {
    const teluguTopics = BRANCH_VIDEO_CATEGORIES.reduce(
      (sum, cat) => sum + cat.topics.length,
      0
    );
    return (
      TELUGU_CHANNELS.length +
      ENGLISH_CHANNELS.length +
      teluguTopics +
      ENGLISH_LESSON_TOPICS.length +
      coursePdfsCount
    );
  }, [coursePdfsCount]);

  // Next uncompleted day on the 30-day roadmap (defaults to Day 1)
  const nextStudyDay = (() => {
    for (let d = 1; d <= 30; d += 1) {
      if (!completedDays.includes(d)) return d;
    }
    return 1;
  })();

  // Recommended Opportunities for Section E (Left Column)
  // Prioritize official organizations (Google, Microsoft, TCS, AICTE, NCS) & branch/skill relevance,
  // plus clearly labeled sample role templates if needed.
  const recommendedOpportunities = useMemo(() => {
    const userSkillsLower = profile.skills.map((s) => s.toLowerCase());
    const branchWords = profile.branch
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 2);

    const scored = OPPORTUNITIES.map((opp) => {
      let score = 0;
      const org = (opp.organization || "").toLowerCase();
      if (org.includes("google") || org.includes("microsoft") || org.includes("tcs")) {
        score += 18;
      }
      if (opp.sourceType === "external-portal") score += 8;
      if (opp.sourceType === "demo") score += 2;
      const text = `${opp.title} ${opp.domain} ${opp.opportunityCategory || ""} ${opp.summary}`.toLowerCase();
      for (const word of branchWords) {
        if (text.includes(word)) score += 3;
      }
      for (const req of opp.requiredSkills || []) {
        if (userSkillsLower.some((us) => req.toLowerCase().includes(us) || us.includes(req.toLowerCase()))) {
          score += 4;
        }
      }
      return { opp, score };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 4).map((item) => item.opp);
  }, [profile.skills, profile.branch]);

  // Learning Resources for Section E (Center Column): English + Branch Telugu resources
  const curatedLearningResources = useMemo(() => {
    const englishCards = ENGLISH_CHANNELS.slice(0, 2).map((ch) => ({
      id: `eng-res-${ch.id}`,
      title: ch.name,
      description: ch.description,
      url: ch.url,
      tag: `English · ${ch.levels[0]}`,
      internalPage: "english-learning" as NavPage,
      videoTopic: undefined as string | undefined,
    }));

    const englishLesson = ENGLISH_LESSON_TOPICS[0];
    const branchTopics = branchVideoCategory.topics.slice(0, 2).map((t) => ({
      id: `tel-res-${t.id}`,
      title: t.topic,
      description: `${t.channelName || "Telugu Video Class"} — ${t.summary}`,
      url: t.verifiedVideoUrl || t.youtubeSearchUrl,
      tag: "Telugu Video",
      internalPage: "video-learning" as NavPage,
      videoTopic: t.topic,
    }));

    return [
      ...englishCards,
      ...(englishLesson
        ? [
            {
              id: `eng-topic-${englishLesson.id}`,
              title: englishLesson.title,
              description: `${englishLesson.channelName} · ${englishLesson.summary}`,
              url: englishLesson.youtubeSearchUrl,
              tag: `English · ${englishLesson.skill}`,
              internalPage: "english-learning" as NavPage,
              videoTopic: undefined,
            },
          ]
        : []),
      ...branchTopics.slice(0, 1),
    ];
  }, [branchVideoCategory]);

  // Real Learning Progress Calculation for Section E (Right Column)
  const learningProgressStats = useMemo(() => {
    const roadmapRatio = Math.min(1, completedDays.length / 30);
    const lessonRatio = Math.min(1, completedLessons.length / 10);
    const testRatio = Math.min(1, testHistory.length / 5);
    const completionPct = Math.round(roadmapRatio * 40 + lessonRatio * 30 + testRatio * 30);

    let statusLabel = "Ready to Begin";
    let message =
      "Complete your first roadmap day, watch a video class, or finish a practice test to start building momentum.";
    if (completionPct >= 80) {
      statusLabel = "Goal Mastered";
      message =
        "Outstanding consistency! Keep sharpening projects and applying through official portals.";
    } else if (completionPct >= 50) {
      statusLabel = "Strong Progress";
      message =
        "You are over halfway toward full readiness. Stay steady with 4 hrs/day practice.";
    } else if (completionPct >= 20) {
      statusLabel = "On Track";
      message =
        "Great start! Continue your daily lessons and take practice tests to verify topic mastery.";
    } else if (completionPct > 0) {
      statusLabel = "Building Momentum";
      message =
        "Your learning streak has started. Complete your next lesson or roadmap day to grow.";
    }

    const radius = 54;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (completionPct / 100) * circumference;

    return {
      completionPct,
      statusLabel,
      message,
      radius,
      circumference,
      strokeDashoffset,
    };
  }, [completedDays.length, completedLessons.length, testHistory.length]);

  const quickAccessCards = [
    {
      title: "Find Jobs & Internships",
      subtitle: "Explore verified portals & roles",
      page: "opportunities" as NavPage,
      icon: BriefcaseBusiness,
      cardBg: "bg-[#EAF3FF] border-blue-200/80 dark:bg-blue-950/50 dark:border-blue-800/70",
      iconWrap: "bg-[#155EEF] text-white",
    },
    {
      title: "Check Skill Gap",
      subtitle: "Compare skills vs target role",
      page: "skill-gap" as NavPage,
      icon: Target,
      cardBg: "bg-[#DDF8E9] border-emerald-200/80 dark:bg-emerald-950/45 dark:border-emerald-800/70",
      iconWrap: "bg-emerald-600 text-white",
    },
    {
      title: "Plan 30 Days",
      subtitle: "4 hrs/day structured schedule",
      page: "roadmap" as NavPage,
      icon: Map,
      cardBg: "bg-[#F0E7FF] border-purple-200/80 dark:bg-purple-950/45 dark:border-purple-800/70",
      iconWrap: "bg-purple-600 text-white",
    },
    {
      title: "Ask AI Query Solver",
      subtitle: "Instant study & career answers",
      page: "ai-query-solver" as NavPage,
      icon: Sparkles,
      cardBg: "bg-[#DFF6FF] border-sky-200/80 dark:bg-sky-950/45 dark:border-sky-800/70",
      iconWrap: "bg-sky-600 text-white",
    },
    {
      title: "English Classes",
      subtitle: "Speaking, grammar & listening",
      page: "english-learning" as NavPage,
      icon: Languages,
      cardBg: "bg-[#FFF0DF] border-amber-200/80 dark:bg-amber-950/45 dark:border-amber-800/70",
      iconWrap: "bg-orange-500 text-white",
    },
    {
      title: "My Workspace",
      subtitle: `${projectsCount} projects · ${conversationsCount} chats`,
      page: "my-profile" as NavPage,
      icon: FolderGit2,
      cardBg: "bg-[#ECFDF5] border-teal-200/80 dark:bg-teal-950/45 dark:border-teal-800/70",
      iconWrap: "bg-teal-600 text-white",
    },
  ];

  const runClarifyRequest = async () => {
    if (advisorInFlightRef.current) return;
    const cleanRole = advisorRole.trim();
    const q = advisorPrompt.trim();
    if (cleanRole.length < 2) {
      setAdvisorError("Please enter your target role (at least 2 characters).");
      setLastFailedStep(null);
      return;
    }
    if (q.length < 3) {
      setAdvisorError("Please enter a career question (at least 3 characters).");
      setLastFailedStep(null);
      return;
    }
    advisorInFlightRef.current = true;
    onUpdateRoleAndSkills(cleanRole, advisorSkills);
    setAdvisorError(null);
    setLastFailedStep(null);
    setGuidanceResult(null);
    setAdvisorStage("loading-clarify");
    try {
      const clarify = await fetchClarifyingQuestions({
        mode: "guidance",
        profile: { ...profile, targetRole: cleanRole, skills: advisorSkills },
        targetRoleOverride: cleanRole,
        topic: q,
      });
      setClarifyNote(clarify.introNote);
      setClarifyQuestions(clarify.questions);
      const initialAnswers: Record<string, string> = {};
      (clarify.questions ?? []).forEach((item) => {
        initialAnswers[item.id] = item.suggestedOptions?.[0] ?? "";
      });
      setClarifyAnswers(initialAnswers);
      setAdvisorStage("clarifying");
    } catch (err) {
      setAdvisorError(err);
      setLastFailedStep("clarify");
      setAdvisorStage("idle");
    } finally {
      advisorInFlightRef.current = false;
    }
  };

  const handleStartGuidance = async (e: React.FormEvent) => {
    e.preventDefault();
    await runClarifyRequest();
  };

  const handleSubmitGuidanceWithClarifications = async () => {
    if (advisorInFlightRef.current) return;
    advisorInFlightRef.current = true;
    const cleanRole = advisorRole.trim() || profile.targetRole;
    setAdvisorError(null);
    setLastFailedStep(null);
    setAdvisorStage("loading-guidance");
    const pairs: QuestionAnswer[] = clarifyQuestions.map((q) => ({
      question: q.question,
      answer: (clarifyAnswers[q.id] || "").trim() || "Not specified",
    }));
    try {
      const res = await askCareerGuidance({
        profile: { ...profile, targetRole: cleanRole, skills: advisorSkills },
        targetRole: cleanRole,
        existingSkills: advisorSkills,
        question: advisorPrompt.trim(),
        clarifications: pairs,
      });
      setGuidanceResult(res);
      setAdvisorStage("done");
    } catch (err) {
      setAdvisorError(err);
      setLastFailedStep("guidance");
      setAdvisorStage("clarifying");
    } finally {
      advisorInFlightRef.current = false;
    }
  };

  return (
    <div className="space-y-6">
      {/* SECTION C: Wide Single Horizontal Light-Blue Career Growth Hero Banner */}
      <section className="overflow-hidden rounded-2xl border border-[#D4E4FF] dark:border-blue-900/60 bg-gradient-to-r from-[#EAF3FF] via-[#F2F7FF] to-[#DFF6FF] dark:from-[#071F50] dark:via-[#09265E] dark:to-[#0F3175] shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-12 items-center gap-2">
          <div className="md:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-center gap-4">
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[#155EEF] dark:text-sky-300">
                {profile.educationLevel} · {profile.degree} in {profile.branch}
                {profile.specialization?.trim() ? ` (${profile.specialization})` : ""}
              </p>
              <h1 className="text-2xl sm:text-3xl lg:text-[34px] font-bold tracking-tight text-[#101B3C] dark:text-white leading-tight [text-wrap:balance]">
                Build Your Career with Confidence
              </h1>
              <p className="text-sm sm:text-base text-[#64748B] dark:text-blue-100/85 max-w-xl leading-relaxed">
                Explore opportunities • Upgrade your skills • Achieve your dreams
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate("opportunities")}
                className="inline-flex items-center gap-2 rounded-xl bg-[#155EEF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1049C7] shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Explore Opportunities</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate("profile")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 dark:border-white/20 bg-white/80 dark:bg-white/10 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#101B3C] dark:text-white hover:bg-white dark:hover:bg-white/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="truncate max-w-[240px]">Target: {profile.targetRole}</span>
              </button>
            </div>
          </div>

          <div className="md:col-span-5 relative flex items-center justify-center md:justify-end p-4 sm:p-5 md:pr-6">
            <div className="relative w-full h-56 sm:h-60 md:h-[250px] lg:h-[270px] flex items-center justify-center md:justify-end overflow-hidden rounded-xl">
              {!heroImgFailed ? (
                <img
                  src={HERO_ILLUSTRATION_PATH}
                  alt="Male college student carrying books and backpack walking confidently with upward growth arrows, charts, gears, graduation cap, and decorative plants"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-contain object-center md:object-right rounded-xl"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#EAF3FF] dark:bg-[#09265E] rounded-xl">
                  <Compass className="w-10 h-10 text-[#155EEF] dark:text-sky-300 mb-2" />
                  <p className="text-sm font-bold text-[#101B3C] dark:text-white">
                    CareerCompass AI
                  </p>
                </div>
              )}

              {/* Overlay on right side of the illustration */}
              <div className="pointer-events-none absolute right-2 sm:right-3 top-3 sm:top-4 rounded-xl bg-white/90 dark:bg-[#071F50]/90 backdrop-blur-xs border border-blue-200/80 dark:border-blue-700/60 px-3 py-1.5 shadow-xs text-right">
                <p className="text-xs sm:text-sm font-bold tracking-tight text-[#155EEF] dark:text-sky-300 leading-tight">
                  Grow Learn Succeed
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION D: Four Equal-Width Statistics Cards */}
      <section
        aria-label="Career statistics overview"
        className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4"
      >
        <button
          type="button"
          onClick={() => onNavigate("opportunities")}
          className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs hover:shadow-md hover:border-blue-300 transition-all text-left cursor-pointer group"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#64748B] dark:text-slate-400">
                Job Opportunities
              </p>
              <p className="mt-1.5 text-2xl font-bold text-[#101B3C] dark:text-white tabular-nums group-hover:text-[#155EEF] transition-colors">
                {jobOpportunitiesCount}
              </p>
            </div>
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#EAF3FF] text-[#155EEF] shrink-0">
              <BriefcaseBusiness className="w-5 h-5" />
            </span>
          </div>
          <p className="mt-2 text-xs text-[#64748B] dark:text-slate-400">
            Official portals &amp; sample role templates
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("internships")}
          className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs hover:shadow-md hover:border-emerald-300 transition-all text-left cursor-pointer group"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#64748B] dark:text-slate-400">
                Internships
              </p>
              <p className="mt-1.5 text-2xl font-bold text-[#101B3C] dark:text-white tabular-nums group-hover:text-emerald-700 transition-colors">
                {internshipOpportunitiesCount}
              </p>
            </div>
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#DDF8E9] text-emerald-700 shrink-0">
              <Handshake className="w-5 h-5" />
            </span>
          </div>
          <p className="mt-2 text-xs text-[#64748B] dark:text-slate-400">
            Branch internship tracks &amp; portals
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("video-learning")}
          className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs hover:shadow-md hover:border-purple-300 transition-all text-left cursor-pointer group"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#64748B] dark:text-slate-400">
                Learning Resources
              </p>
              <p className="mt-1.5 text-2xl font-bold text-[#101B3C] dark:text-white tabular-nums group-hover:text-purple-700 transition-colors">
                {learningResourcesCount}
              </p>
            </div>
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#F0E7FF] text-purple-700 shrink-0">
              <GraduationCap className="w-5 h-5" />
            </span>
          </div>
          <p className="mt-2 text-xs text-[#64748B] dark:text-slate-400">
            Video classes, channels &amp; Course PDFs
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("roadmap")}
          className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs hover:shadow-md hover:border-orange-300 transition-all text-left cursor-pointer group"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#64748B] dark:text-slate-400">
                30-Day Learning Plan
              </p>
              <p className="mt-1.5 text-lg sm:text-xl font-bold text-[#101B3C] dark:text-white tabular-nums group-hover:text-orange-600 transition-colors">
                {completedDays.length === 0
                  ? "Start Your Journey"
                  : `Day ${nextStudyDay} (${completedDays.length}/30)`}
              </p>
            </div>
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF0DF] text-orange-600 shrink-0">
              <CalendarDays className="w-5 h-5" />
            </span>
          </div>
          <p className="mt-2 text-xs text-[#64748B] dark:text-slate-400">
            4 hrs/day · 120-hour career plan
          </p>
        </button>
      </section>

      {/* SECTION E: Three-Column Main Dashboard Content */}
      <section
        aria-label="Main Career Dashboard Content"
        className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch"
      >
        {/* LEFT COLUMN: Recommended Opportunities */}
        <div className="md:col-span-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between gap-4 min-w-0">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#101B3C] dark:text-white">
                Recommended Opportunities
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                Official portals &amp; branch-matched student tracks
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("opportunities")}
              className="text-xs font-semibold text-[#155EEF] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              View All
            </button>
          </div>

          <div className="space-y-3 flex-1">
            {recommendedOpportunities.map((opp) => {
              const isDemo = opp.sourceType === "demo";
              return (
                <div
                  key={opp.id}
                  className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-[#F5F8FF]/60 dark:bg-slate-800/50 p-3.5 hover:border-blue-300 dark:hover:border-blue-700 transition-colors space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <CompanyLogo
                        organization={opp.organization}
                        isSample={isDemo}
                        size="md"
                      />
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-[#101B3C] dark:text-white leading-snug line-clamp-1">
                          {opp.title}
                        </h3>
                        <p className="text-xs font-medium text-[#64748B] dark:text-slate-300 truncate mt-0.5">
                          {opp.organization || "Sample Role Template"}
                        </p>
                        <p className="text-[11px] text-[#64748B] dark:text-slate-400 flex items-center gap-1 mt-1">
                          <MapPin className="w-3 h-3 shrink-0 text-[#155EEF]" />
                          <span className="truncate">{opp.location}</span>
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200/60 dark:border-slate-700/60">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-[#EAF3FF] dark:bg-blue-950/70 px-2 py-0.5 text-[11px] font-semibold text-[#155EEF] dark:text-blue-300">
                        {opp.category}
                      </span>
                      <span className="rounded-md bg-[#DFF6FF] dark:bg-sky-950/70 px-2 py-0.5 text-[11px] font-semibold text-sky-800 dark:text-sky-300">
                        {opp.workType}
                      </span>
                      {isDemo && (
                        <span className="rounded-md bg-[#FFF0DF] dark:bg-amber-950/70 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                          Demonstration Data
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {opp.externalUrl && (
                        <a
                          href={opp.externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open official portal for ${opp.title}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-[11px] font-semibold text-[#64748B] dark:text-slate-300 hover:text-[#155EEF] hover:border-blue-300 transition-colors"
                        >
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          onOpenOpportunityDetail
                            ? onOpenOpportunityDetail({
                                searchQuery: opp.title,
                                category: opp.opportunityCategory,
                                pageMode: opp.category === "Internship" ? "internships" : "opportunities",
                              })
                            : onNavigate("opportunities")
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-[#155EEF] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#1049C7] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <span>View Details</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* CENTER COLUMN: Learning Resources */}
        <div className="md:col-span-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between gap-4 min-w-0">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#101B3C] dark:text-white">
                Learning Resources
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                English &amp; Telugu video classes
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("english-learning")}
              className="text-xs font-semibold text-[#155EEF] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              English Classes
            </button>
          </div>

          <div className="space-y-3 flex-1">
            {curatedLearningResources.map((res) => (
              <div
                key={res.id}
                className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-[#F5F8FF]/60 dark:bg-slate-800/50 p-3.5 hover:border-blue-300 dark:hover:border-blue-700 transition-colors space-y-2"
              >
                <div className="flex items-start gap-3">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 dark:bg-rose-950/60 text-red-600 border border-rose-100 dark:border-rose-900 shrink-0 mt-0.5">
                    <Youtube className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#101B3C] dark:text-white truncate">
                        {res.title}
                      </h3>
                    </div>
                    <p className="text-[11px] font-medium text-[#155EEF] dark:text-blue-300 mt-0.5">
                      {res.tag}
                    </p>
                    <p className="text-xs text-[#64748B] dark:text-slate-400 line-clamp-2 mt-1">
                      {res.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/60 dark:border-slate-700/60">
                  <button
                    type="button"
                    onClick={() =>
                      res.videoTopic ? onOpenVideoTopic(res.videoTopic) : onNavigate(res.internalPage)
                    }
                    className="text-[11px] font-semibold text-[#64748B] dark:text-slate-300 hover:text-[#155EEF] cursor-pointer"
                  >
                    Open in App
                  </button>
                  <a
                    href={res.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#155EEF] dark:text-blue-400 hover:underline whitespace-nowrap"
                  >
                    <span>Open Resource</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT COLUMN: Your Learning Progress (Circular SVG) */}
        <div className="md:col-span-3 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between gap-4 min-w-0">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-base sm:text-lg font-bold text-[#101B3C] dark:text-white">
              Your Learning Progress
            </h2>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#FFF0DF] text-amber-600 shrink-0">
              <Award className="w-4 h-4" />
            </span>
          </div>

          <div className="flex flex-col items-center text-center py-2 space-y-4">
            <div className="relative inline-flex items-center justify-center">
              <svg
                width="140"
                height="140"
                viewBox="0 0 140 140"
                className="-rotate-90"
                role="img"
                aria-label={`Learning completion ${learningProgressStats.completionPct}%`}
              >
                <circle
                  cx="70"
                  cy="70"
                  r={learningProgressStats.radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="12"
                  className="text-[#EAF3FF] dark:text-slate-800"
                />
                <circle
                  cx="70"
                  cy="70"
                  r={learningProgressStats.radius}
                  fill="none"
                  stroke="#155EEF"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={learningProgressStats.circumference}
                  strokeDashoffset={learningProgressStats.strokeDashoffset}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-[#101B3C] dark:text-white tabular-nums">
                  {learningProgressStats.completionPct}%
                </span>
                <span className="text-[11px] font-medium text-[#64748B] dark:text-slate-400">
                  Completed
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DDF8E9] dark:bg-emerald-950/70 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{learningProgressStats.statusLabel}</span>
              </span>
              <p className="text-xs text-[#64748B] dark:text-slate-400 leading-relaxed pt-1">
                {learningProgressStats.message}
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-[#F5F8FF] dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700 p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#64748B] dark:text-slate-400">Roadmap Days</span>
              <span className="font-bold text-[#101B3C] dark:text-white tabular-nums">
                {completedDays.length} / 30
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#64748B] dark:text-slate-400">Lessons Watched</span>
              <span className="font-bold text-[#101B3C] dark:text-white tabular-nums">
                {completedLessons.length}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#64748B] dark:text-slate-400">Tests Attempted</span>
              <span className="font-bold text-[#101B3C] dark:text-white tabular-nums">
                {testHistory.length}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION F & G: Quick Access (6 Colorful Shortcut Cards) + Career Success Banner (Bottom-Right) */}
      <section
        aria-label="Quick Access and Career Mission"
        className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch"
      >
        {/* SECTION F: Quick Access */}
        <div className="md:col-span-8 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-4 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#101B3C] dark:text-white">
                Quick Access
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Jump directly to any CareerCompass AI module
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
            {quickAccessCards.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.title}
                  type="button"
                  onClick={() => onNavigate(card.page)}
                  className={`rounded-xl border p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-sm cursor-pointer flex items-start gap-3 ${card.cardBg}`}
                >
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-xl shrink-0 shadow-xs ${card.iconWrap}`}
                  >
                    <Icon className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#101B3C] dark:text-white leading-snug">
                      {card.title}
                    </p>
                    <p className="text-xs text-[#64748B] dark:text-slate-300 mt-0.5">
                      {card.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* SECTION G: Dark Navy Career Success Promotional Card with Gold Trophy Illustration */}
        <div className="md:col-span-4 rounded-2xl bg-gradient-to-br from-[#071F50] via-[#09265E] to-[#10347A] text-white p-6 shadow-md border border-[#155EEF]/30 flex flex-col justify-between gap-4 min-w-0">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-amber-300 tracking-wide">
                CareerCompass AI Mission
              </p>
              <h2 className="text-xl font-bold text-white leading-snug [text-wrap:balance]">
                Your Career Success is Our Mission!
              </h2>
              <p className="text-xs text-blue-100/85 leading-relaxed">
                Stay consistent with 4 hours/day of guided study, practice tests, and real opportunities.
              </p>
            </div>

            {/* Custom Gold Trophy Illustration */}
            <div
              aria-hidden="true"
              className="inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/10 border border-amber-300/30 p-2.5"
            >
              <svg viewBox="0 0 64 64" className="w-full h-full">
                <defs>
                  <linearGradient id="trophyGold" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FDE68A" />
                    <stop offset="55%" stopColor="#FBBF24" />
                    <stop offset="100%" stopColor="#D97706" />
                  </linearGradient>
                </defs>
                <path
                  d="M18 12h28v14c0 8.5-6.2 15-14 15s-14-6.5-14-15V12z"
                  fill="url(#trophyGold)"
                />
                <path
                  d="M18 16h-6c-1.5 0-2.5 1.2-2.5 2.8 0 5.5 3.6 10 8.5 10.7"
                  fill="none"
                  stroke="#FBBF24"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                <path
                  d="M46 16h6c1.5 0 2.5 1.2 2.5 2.8 0 5.5-3.6 10-8.5 10.7"
                  fill="none"
                  stroke="#FBBF24"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                <rect x="29" y="40" width="6" height="9" rx="1.5" fill="#F59E0B" />
                <rect x="21" y="49" width="22" height="5" rx="2.5" fill="url(#trophyGold)" />
                <path
                  d="M32 17l1.9 3.8 4.2.6-3 2.9.7 4.2L32 26.5l-3.8 2 .7-4.2-3-2.9 4.2-.6z"
                  fill="#FFFBEB"
                />
              </svg>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() =>
                roadmap ? onOpenRoadmapDayWorkflow(nextStudyDay) : onNavigate("roadmap")
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-[#071F50] hover:bg-amber-300 transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>{roadmap ? `Continue Day ${nextStudyDay}` : "Start 30-Day Plan"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate("practice-tests")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Practice Tests</span>
            </button>
          </div>
        </div>
      </section>

      {/* PRESERVED: Learning Performance Dashboard */}
      <LearningPerformanceSection
        branch={profile.branch}
        completedLessons={completedLessons}
        testHistory={testHistory}
        completedDays={completedDays}
        onNavigate={onNavigate}
        onRetakeOrReviewTest={(params) => onStartPracticeTest(params)}
      />

      {/* PRESERVED: Learn with Telugu Video Classes Section */}
      <section
        aria-label="Learn with Telugu Video Classes"
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-[#101B3C] dark:text-white">
              Learn with Telugu Video Classes
            </h2>
            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
              Recommended Telugu channels and branch-aligned topics for{" "}
              <strong className="text-[#155EEF] dark:text-blue-400">{branchVideoCategory.title}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenVideoTopic()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#155EEF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1049C7] shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Open Video Classroom</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {TELUGU_CHANNELS.map((ch) => (
            <a
              key={ch.id}
              href={ch.url}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F5F8FF]/60 dark:bg-slate-800/50 p-3.5 hover:border-blue-300 hover:bg-[#EAF3FF]/60 dark:hover:bg-slate-800 transition-colors flex flex-col justify-between gap-2"
            >
              <div className="space-y-1">
                <p className="text-xs font-bold text-[#101B3C] dark:text-white flex items-center gap-1.5">
                  <Youtube className="w-3.5 h-3.5 text-red-600 shrink-0" />
                  <span className="truncate">{ch.name}</span>
                </p>
                <p className="text-[11px] text-[#64748B] dark:text-slate-400 line-clamp-2">
                  {ch.focus}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#155EEF] dark:text-blue-400">
                <span>Visit Channel</span>
                <ExternalLink className="w-3 h-3" />
              </span>
            </a>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs font-semibold text-[#101B3C] dark:text-slate-200">
            Suggested Topics for {branchVideoCategory.title}:
          </span>
          {branchVideoCategory.topics.slice(0, 5).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onOpenVideoTopic(t.topic)}
              className="rounded-lg border border-blue-100 dark:border-blue-900 bg-[#EAF3FF] dark:bg-blue-950/60 hover:bg-[#155EEF] hover:text-white hover:border-[#155EEF] px-2.5 py-1 text-xs font-medium text-[#155EEF] dark:text-blue-300 transition-colors cursor-pointer"
            >
              {t.topic}
            </button>
          ))}
        </div>
      </section>

      {/* PRESERVED: AI Career Guidance Assistant + Saved Opportunities & Focus Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-semibold text-[#101B3C] dark:text-white">
                AI Career Guidance Assistant
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                Server-side Gemini AI · Confirm your target role &amp; skills before advice
              </p>
            </div>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#EAF3FF] text-[#155EEF] border border-blue-100 shrink-0">
              <Sparkles className="w-4 h-4" />
            </span>
          </div>

          <form onSubmit={handleStartGuidance} className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="dashboard-target-role"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Target Career Role
              </label>
              <input
                id="dashboard-target-role"
                type="text"
                value={advisorRole}
                onChange={(e) => setAdvisorRole(e.target.value)}
                placeholder="e.g., Junior Full-Stack Developer"
                maxLength={120}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F8FF] dark:bg-slate-800 px-3 py-2 text-xs sm:text-sm text-[#101B3C] dark:text-white focus:bg-white dark:focus:bg-slate-900 focus:border-[#155EEF] focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>

            <InlineSkillsEditor
              idPrefix="dashboard"
              skills={advisorSkills}
              onChange={setAdvisorSkills}
              helperText="Synced with your profile"
            />

            <div>
              <label
                htmlFor="dashboard-guidance-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                What career guidance do you need today?
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="dashboard-guidance-input"
                  type="text"
                  value={advisorPrompt}
                  onChange={(e) => setAdvisorPrompt(e.target.value)}
                  placeholder={`e.g., What portfolio project stands out for ${advisorRole || profile.targetRole}?`}
                  maxLength={500}
                  className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F8FF] dark:bg-slate-800 px-3.5 py-2.5 text-sm text-[#101B3C] dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:border-[#155EEF] focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                />
                <button
                  type="submit"
                  disabled={
                    advisorStage === "loading-clarify" || advisorStage === "loading-guidance"
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#155EEF] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1049C7] shadow-xs disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {advisorStage === "loading-clarify" ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span>Ask AI</span>
                </button>
              </div>
            </div>

            {advisorStage === "idle" && (
              <div className="flex flex-wrap gap-2">
                {[
                  `What projects help for ${advisorRole || profile.targetRole}?`,
                  "How should I prepare for technical interviews as a fresher?",
                  "How to prioritize my next 3 skills for internship readiness?",
                ].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => setAdvisorPrompt(sample)}
                    className="text-xs text-[#155EEF] dark:text-blue-300 bg-[#EAF3FF] dark:bg-blue-950/60 hover:bg-blue-100 rounded-md px-2.5 py-1.5 text-left transition-colors cursor-pointer"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            )}
          </form>

          {Boolean(advisorError) && (
            <div className="mt-4">
              <AiErrorFallbackCard
                error={advisorError}
                loading={advisorStage === "loading-clarify" || advisorStage === "loading-guidance"}
                onRetry={
                  lastFailedStep === "guidance"
                    ? handleSubmitGuidanceWithClarifications
                    : lastFailedStep === "clarify"
                    ? runClarifyRequest
                    : undefined
                }
              />
            </div>
          )}

          {(advisorStage === "loading-clarify" || advisorStage === "loading-guidance") && (
            <div className="mt-5 flex items-center gap-3 rounded-xl border border-blue-200 bg-[#EAF3FF] px-4 py-4 text-xs sm:text-sm text-[#101B3C]">
              <Loader2 className="w-4 h-4 animate-spin text-[#155EEF] shrink-0" />
              <span>
                {advisorStage === "loading-clarify"
                  ? "Preparing clarifying questions based on your role and skills..."
                  : "Generating structured career guidance with Gemini AI..."}
              </span>
            </div>
          )}

          {advisorStage === "clarifying" && clarifyQuestions.length > 0 && (
            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4">
              <p className="text-xs font-medium text-[#155EEF]">{clarifyNote}</p>
              <div className="space-y-3">
                {clarifyQuestions.map((q) => (
                  <div key={q.id} className="space-y-1.5">
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {q.question}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {(q.suggestedOptions ?? []).map((opt) => {
                        const selected = clarifyAnswers[q.id] === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              setClarifyAnswers((prev) => ({ ...prev, [q.id]: opt }))
                            }
                            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                              selected
                                ? "bg-[#155EEF] text-white shadow-xs"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-[#EAF3FF] hover:text-[#155EEF]"
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleSubmitGuidanceWithClarifications}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#155EEF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1049C7] shadow-xs transition-colors cursor-pointer"
                >
                  <span>Get Personalized Guidance</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setAdvisorStage("idle")}
                  className="text-xs font-medium text-[#64748B] hover:text-[#101B3C] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {advisorStage === "done" && guidanceResult && (
            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-5">
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-[#101B3C] dark:text-white">
                  Career Guidance Summary
                </h3>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {guidanceResult.summaryAnswer}
                </p>
              </div>

              {guidanceResult.skillRecommendations?.length > 0 && (
                <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <h3 className="text-sm font-semibold text-[#101B3C] dark:text-white">
                    Skill Recommendations
                  </h3>
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                    {guidanceResult.skillRecommendations.map((rec, i) => (
                      <li key={i} className="py-2.5 first:pt-1 last:pb-1 text-xs sm:text-sm">
                        <p className="font-semibold text-[#101B3C] dark:text-white">
                          {rec.skill}{" "}
                          <span className="text-xs font-medium text-[#155EEF]">
                            · {rec.priority}
                          </span>
                        </p>
                        <p className="text-[#64748B] dark:text-slate-400 mt-0.5">{rec.reason}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <h3 className="text-sm font-semibold text-[#101B3C] dark:text-white">
                  Actionable Tasks This Week
                </h3>
                <ul className="space-y-2">
                  {(guidanceResult.actionSteps ?? []).map((step, i) => {
                    const alreadyInFocus = focusTasks.some(
                      (t) => t.title.toLowerCase() === step.stepTitle.trim().toLowerCase()
                    );
                    return (
                      <li
                        key={i}
                        className="flex items-start justify-between gap-3 text-xs sm:text-sm text-slate-700 dark:text-slate-300"
                      >
                        <div>
                          <span className="font-semibold text-[#101B3C] dark:text-white">
                            {step.stepTitle}:{" "}
                          </span>
                          <span>{step.detail}</span>
                        </div>
                        <button
                          type="button"
                          disabled={alreadyInFocus}
                          onClick={() =>
                            onAddFocusTask({
                              title: step.stepTitle,
                              category: "Skill",
                              estimatedMinutes: 30,
                              source: "custom",
                            })
                          }
                          className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                            alreadyInFocus
                              ? "text-emerald-700 cursor-default"
                              : "text-[#155EEF] hover:underline cursor-pointer"
                          }`}
                        >
                          {alreadyInFocus ? "In Focus" : "+ Focus"}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {guidanceResult.followUpQuestions?.length > 0 && (
                <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Follow-Up Questions to Explore
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {guidanceResult.followUpQuestions.map((fq, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          setAdvisorPrompt(fq);
                          setAdvisorStage("idle");
                        }}
                        className="rounded-md bg-[#EAF3FF] hover:bg-blue-100 px-2.5 py-1.5 text-xs text-[#155EEF] text-left transition-colors cursor-pointer"
                      >
                        {fq}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <p className="text-xs text-[#64748B] border-t border-slate-100 dark:border-slate-800 pt-3">
                {guidanceResult.disclaimer}
              </p>
            </div>
          )}
        </section>

        <div className="lg:col-span-5 space-y-6">
          {/* Saved Opportunities */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-[#101B3C] dark:text-white">
                  Saved Opportunities
                </h2>
                <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                  Bookmarked internships, fresher roles, and portals
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("opportunities")}
                className="text-xs font-semibold text-[#155EEF] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Browse All
              </button>
            </div>

            {savedOpportunities.length === 0 ? (
              <div className="py-6 text-center space-y-3">
                <Bookmark className="w-7 h-7 text-slate-300 mx-auto" />
                <p className="text-sm text-[#64748B] dark:text-slate-400">
                  No opportunities bookmarked yet.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate("opportunities")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#155EEF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1049C7] shadow-xs cursor-pointer"
                >
                  Explore Opportunities
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {savedOpportunities.slice(0, 4).map((opp) => {
                  const appStatus = applications[opp.id]?.status;
                  return (
                    <div key={opp.id} className="py-3 flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <CompanyLogo
                          organization={opp.organization}
                          isSample={opp.sourceType === "demo"}
                          size="sm"
                        />
                        <div className="space-y-1 min-w-0">
                          <p className="text-sm font-semibold text-[#101B3C] dark:text-white truncate">
                            {opp.title}
                          </p>
                          <p className="text-xs text-[#64748B] dark:text-slate-400">
                            {opp.organization ? `${opp.organization} · ` : ""}
                            {opp.workType ? `${opp.workType} · ` : ""}
                            <span
                              className={
                                opp.sourceType === "demo"
                                  ? "font-semibold text-amber-700"
                                  : "font-semibold text-emerald-700"
                              }
                            >
                              {opp.sourceLabel}
                            </span>
                            {appStatus && (
                              <>
                                <span aria-hidden="true"> · </span>
                                <span className="font-semibold text-[#155EEF]">
                                  Status: {appStatus}
                                </span>
                              </>
                            )}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate("opportunities")}
                        className="text-xs font-semibold text-[#155EEF] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Open
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Today's Focus Tasks */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-[#101B3C] dark:text-white">
                  Today&apos;s Focus Tasks
                </h2>
                <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5 tabular-nums">
                  {completedFocusCount} of {focusTasks.length} completed
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("focus")}
                className="text-xs font-semibold text-[#155EEF] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open Focus Mode
              </button>
            </div>

            {focusTasks.length === 0 ? (
              <div className="py-6 text-center space-y-3">
                <p className="text-sm text-[#64748B] dark:text-slate-400">
                  Your daily focus list is clear.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate("focus")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#155EEF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1049C7] shadow-xs cursor-pointer"
                >
                  Add Focus Goal
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {focusTasks.slice(0, 5).map((task) => (
                  <li key={task.id} className="py-3 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onToggleFocusTask(task.id)}
                      className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer group"
                    >
                      {task.completed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-slate-400 group-hover:text-[#155EEF] mt-0.5 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-medium truncate ${
                            task.completed
                              ? "line-through text-slate-400"
                              : "text-[#101B3C] dark:text-white"
                          }`}
                        >
                          {task.title}
                        </p>
                        <p className="text-xs text-[#64748B] dark:text-slate-400 tabular-nums">
                          {task.category} · {task.estimatedMinutes} min
                        </p>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
