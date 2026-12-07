import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ExternalLink,
  Lightbulb,
  ListPlus,
  Loader2,
  Map,
  Play,
  Sparkles,
  Target,
} from "lucide-react";
import { AiErrorFallbackCard } from "./AiErrorFallbackCard";
import { InlineSkillsEditor } from "./InlineSkillsEditor";
import { fetchClarifyingQuestions, generateCareerRoadmap } from "../services/api";
import {
  findRecommendedLessonForTopic,
  toSafeYouTubeEmbedUrl,
} from "../data/teluguLearning";
import {
  buildDailyTimeBreakdown,
  buildFallbackRoadmap,
  formatMinutesAsHoursLabel,
} from "../utils/careerFallbacks";
import type {
  CareerProfile,
  CareerRoadmap,
  ClarifyingQuestion,
  DayWorkflowProgress,
  FocusTask,
  NavPage,
  QuestionAnswer,
  RoadmapDayTask,
  SkillGapAnalysis,
  TestDifficulty,
} from "../types";

interface RoadmapPageProps {
  profile: CareerProfile;
  skillGap: SkillGapAnalysis | null;
  roadmap: CareerRoadmap | null;
  completedDays: number[];
  focusTasks: FocusTask[];
  dayWorkflows: Record<number, DayWorkflowProgress>;
  initialFocusDay?: number | null;
  onClearInitialFocusDay?: () => void;
  onSaveRoadmap: (next: CareerRoadmap) => void;
  onToggleDay: (day: number) => void;
  onUpdateDayWorkflowStep: (
    day: number,
    patch: Partial<Omit<DayWorkflowProgress, "day" | "updatedAt">>
  ) => void;
  onSendDayToFocus: (task: RoadmapDayTask) => void;
  onUpdateRoleAndSkills: (targetRole: string, skills: string[]) => void;
  onNavigate: (page: NavPage) => void;
  onStartDayPracticeTest: (params: {
    topic: string;
    branch: string;
    roadmapDay: number;
    weekNumber: number;
    difficulty: TestDifficulty;
  }) => void;
  onScheduleStudyReminder?: (topicTitle: string, targetPage?: NavPage) => Promise<void>;
}

const DAILY_HOUR_PRESETS = [2, 3, 4, 5];
const DEFAULT_DAILY_MINUTES = 240;

const WORKFLOW_STEPS_META: Array<{
  stepNum: number;
  key: keyof Omit<DayWorkflowProgress, "day" | "updatedAt">;
  label: string;
}> = [
  { stepNum: 1, key: "step1OpenedRoadmap", label: "STEP 1: Open today's roadmap" },
  { stepNum: 2, key: "step2ReadObjectives", label: "STEP 2: Read the learning objectives" },
  {
    stepNum: 3,
    key: "step3WatchedVideo",
    label: "STEP 3: Watch the recommended Telugu YouTube lesson",
  },
  { stepNum: 4, key: "step4ReviewedConcepts", label: "STEP 4: Review the important concepts" },
  { stepNum: 5, key: "step5CompletedExercise", label: "STEP 5: Complete the practical exercise" },
  { stepNum: 6, key: "step6TookTest", label: "STEP 6: Take today's practice test" },
  { stepNum: 7, key: "step7ViewedResults", label: "STEP 7: View the result and explanations" },
  { stepNum: 8, key: "step8MarkedCompleted", label: "STEP 8: Mark the learning task completed" },
];

export const RoadmapPage: React.FC<RoadmapPageProps> = ({
  profile,
  skillGap,
  roadmap,
  completedDays,
  focusTasks,
  dayWorkflows,
  initialFocusDay,
  onClearInitialFocusDay,
  onSaveRoadmap,
  onToggleDay,
  onUpdateDayWorkflowStep,
  onSendDayToFocus,
  onUpdateRoleAndSkills,
  onNavigate,
  onStartDayPracticeTest,
  onScheduleStudyReminder,
}) => {
  const initialDailyMinutes = roadmap?.dailyMinutes ?? DEFAULT_DAILY_MINUTES;

  const [targetRole, setTargetRole] = useState(
    roadmap?.targetRole || skillGap?.targetRole || profile.targetRole
  );
  const [skillsDraft, setSkillsDraft] = useState<string[]>(profile.skills);
  const [dailyHoursInput, setDailyHoursInput] = useState<number>(
    Math.round((initialDailyMinutes / 60) * 10) / 10
  );
  const [selectedWeekTab, setSelectedWeekTab] = useState<number | "all">("all");
  const [activeLessonDay, setActiveLessonDay] = useState<number | null>(initialFocusDay ?? null);
  const [stage, setStage] = useState<
    "idle" | "clarifying" | "loading-clarify" | "loading-roadmap"
  >("idle");
  const [clarifyNote, setClarifyNote] = useState("");
  const [questions, setQuestions] = useState<ClarifyingQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [error, setError] = useState<unknown>(null);
  const [lastFailedStep, setLastFailedStep] = useState<"clarify" | "roadmap" | null>(null);
  const [sentToastDay, setSentToastDay] = useState<number | null>(null);
  const toastTimerRef = React.useRef<number | null>(null);
  const inFlightRef = React.useRef(false);

  React.useEffect(() => {
    setSkillsDraft(profile.skills);
  }, [profile.skills]);

  React.useEffect(() => {
    setTargetRole(profile.targetRole);
  }, [profile.targetRole]);

  React.useEffect(() => {
    if (typeof initialFocusDay === "number") {
      setActiveLessonDay(initialFocusDay);
      onUpdateDayWorkflowStep(initialFocusDay, { step1OpenedRoadmap: true });
    }
  }, [initialFocusDay, onUpdateDayWorkflowStep]);

  React.useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const missingSkillsList = useMemo(() => {
    if (skillGap && Array.isArray(skillGap.missingSkills) && skillGap.missingSkills.length > 0) {
      return skillGap.missingSkills.map((m) => m.skill);
    }
    return [];
  }, [skillGap]);

  const roadmapWeeks = useMemo(
    () => (Array.isArray(roadmap?.weeks) ? roadmap.weeks : []),
    [roadmap]
  );

  const totalDays = useMemo(() => {
    if (!roadmap) return 30;
    const count = roadmapWeeks.reduce(
      (sum, w) => sum + (Array.isArray(w.days) ? w.days.length : 0),
      0
    );
    return count || roadmap.totalDays || 30;
  }, [roadmap, roadmapWeeks]);

  const completionPct = Math.min(100, Math.round((completedDays.length / totalDays) * 100));

  const normalizedDailyHours = useMemo(() => {
    const raw = Number.isFinite(dailyHoursInput) ? dailyHoursInput : 4;
    return Math.max(0.5, Math.min(8, Math.round(raw * 2) / 2));
  }, [dailyHoursInput]);

  const normalizedDailyMinutes = Math.round(normalizedDailyHours * 60);
  const plannedTotalHours = Math.round(normalizedDailyHours * 30 * 10) / 10;

  const activeRoadmapDailyMinutes = roadmap?.dailyMinutes ?? normalizedDailyMinutes;
  const activeRoadmapDailyHoursLabel = formatMinutesAsHoursLabel(activeRoadmapDailyMinutes);
  const activeRoadmapPlannedHours =
    roadmap?.totalPlannedHours ??
    Math.round(((activeRoadmapDailyMinutes * totalDays) / 60) * 10) / 10;

  const executeRoadmapGeneration = async (clarifications: QuestionAnswer[]) => {
    if (inFlightRef.current) return;
    const role = targetRole.trim();
    if (role.length < 2) {
      setError("Please enter a target career role (at least 2 characters).");
      setLastFailedStep(null);
      return;
    }

    inFlightRef.current = true;
    const updatedProfile: CareerProfile = {
      ...profile,
      targetRole: role,
      skills: skillsDraft,
    };
    onUpdateRoleAndSkills(role, skillsDraft);
    setError(null);
    setLastFailedStep(null);
    setStage("loading-roadmap");

    try {
      const next = await generateCareerRoadmap({
        profile: updatedProfile,
        targetRole: role,
        dailyMinutes: normalizedDailyMinutes,
        missingSkills: missingSkillsList,
        clarifications,
      });
      onSaveRoadmap({
        ...next,
        dailyMinutes: next.dailyMinutes ?? normalizedDailyMinutes,
        totalDays: 30,
        totalPlannedHours: next.totalPlannedHours ?? plannedTotalHours,
      });
      setSelectedWeekTab("all");
      setStage("idle");
    } catch (err) {
      setError(err);
      setLastFailedStep("roadmap");
      const fallbackRoadmap = buildFallbackRoadmap(
        updatedProfile,
        role,
        missingSkillsList,
        normalizedDailyMinutes
      );
      onSaveRoadmap(fallbackRoadmap);
      setSelectedWeekTab("all");
      setStage("idle");
    } finally {
      inFlightRef.current = false;
    }
  };

  const handleGenerateDirectly = async (e: React.FormEvent) => {
    e.preventDefault();
    const clarifications: QuestionAnswer[] =
      questions.length > 0
        ? questions.map((q) => ({
            question: q.question,
            answer: (answers[q.id] || "").trim() || "Not specified",
          }))
        : [];
    await executeRoadmapGeneration(clarifications);
  };

  const runClarifyStep = async () => {
    if (inFlightRef.current) return;
    const role = targetRole.trim();
    if (role.length < 2) {
      setError("Please enter a target career role.");
      setLastFailedStep(null);
      return;
    }
    inFlightRef.current = true;
    onUpdateRoleAndSkills(role, skillsDraft);
    setError(null);
    setLastFailedStep(null);
    setStage("loading-clarify");
    try {
      const clarify = await fetchClarifyingQuestions({
        mode: "roadmap",
        profile: { ...profile, targetRole: role, skills: skillsDraft },
        targetRoleOverride: role,
        topic:
          missingSkillsList.length > 0
            ? `Daily study time: ${normalizedDailyHours} hours/day (${plannedTotalHours} hours over 30 days). Prioritize: ${missingSkillsList
                .slice(0, 5)
                .join(", ")}`
            : `Daily study time: ${normalizedDailyHours} hours/day (${plannedTotalHours} hours over 30 days)`,
      });
      setClarifyNote(clarify.introNote);
      setQuestions(clarify.questions);
      const defaults: Record<string, string> = {};
      (clarify.questions ?? []).forEach((q) => {
        defaults[q.id] = q.suggestedOptions?.[0] ?? "";
      });
      setAnswers(defaults);
      setStage("clarifying");
    } catch (err) {
      setError(err);
      setLastFailedStep("clarify");
      setStage("idle");
    } finally {
      inFlightRef.current = false;
    }
  };

  const handleGenerateWithClarifications = async () => {
    const clarifications: QuestionAnswer[] = questions.map((q) => ({
      question: q.question,
      answer: (answers[q.id] || "").trim() || "Not specified",
    }));
    await executeRoadmapGeneration(clarifications);
  };

  const handleSendToFocus = (dayTask: RoadmapDayTask) => {
    onSendDayToFocus(dayTask);
    setSentToastDay(dayTask.day);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setSentToastDay(null), 2500);
  };

  const handleWatchLesson = (dayTask: RoadmapDayTask) => {
    const opening = activeLessonDay !== dayTask.day;
    setActiveLessonDay(opening ? dayTask.day : null);
    if (!opening && onClearInitialFocusDay) {
      onClearInitialFocusDay();
    }
    if (opening) {
      onUpdateDayWorkflowStep(dayTask.day, {
        step1OpenedRoadmap: true,
        step2ReadObjectives: true,
        step3WatchedVideo: true,
      });
    }
  };

  const visibleWeeks = useMemo(() => {
    if (!roadmap) return [];
    if (selectedWeekTab === "all") return roadmapWeeks;
    return roadmapWeeks.filter((w) => w.weekNumber === selectedWeekTab);
  }, [roadmap, roadmapWeeks, selectedWeekTab]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 mt-0.5">
            <Map className="w-5 h-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-navy-950">Personalized 30-Day Roadmap</h1>
            <p className="text-sm text-slate-600 mt-1">
              Structured 4-week, 30-day learning and practice plan tailored to your{" "}
              <strong className="font-semibold text-blue-700">{profile.branch}</strong> profile with
              Telugu video lessons, daily practical work, and practice tests.
            </p>
          </div>
        </div>
        {sentToastDay !== null && (
          <button
            type="button"
            onClick={() => onNavigate("focus")}
            className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Added Day {sentToastDay} to Focus Mode — Open Focus Mode
          </button>
        )}
      </div>

      {/* Planned Study Commitment Summary (Default: 4 hours/day · 30 days · 120 hours) */}
      <section
        aria-label="Planned learning commitment"
        className="grid grid-cols-1 sm:grid-cols-3 gap-4"
      >
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-500">Daily learning time</p>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <p className="mt-1.5 text-xl font-bold text-navy-950 tabular-nums">
            {formatMinutesAsHoursLabel(normalizedDailyMinutes)}
          </p>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {normalizedDailyMinutes} minutes split into 4 blocks (Video, Concepts, Practical, Testing)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-500">Total duration</p>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
              <Calendar className="w-4 h-4" />
            </span>
          </div>
          <p className="mt-1.5 text-xl font-bold text-navy-950 tabular-nums">30 days</p>
          <p className="text-xs text-slate-500 mt-0.5">
            4 progressive weeks from fundamentals to assessments &amp; interviews
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-500">Total planned learning time</p>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100">
              <Target className="w-4 h-4" />
            </span>
          </div>
          <p className="mt-1.5 text-xl font-bold text-navy-950 tabular-nums">
            {plannedTotalHours} hours
          </p>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {normalizedDailyHours} hrs/day × 30 days
          </p>
        </div>
      </section>

      {/* 8-Step Daily Learning & Testing Workflow Banner */}
      <section
        aria-label="8-Step Daily Learning and Testing Workflow"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-navy-950">
              Daily Learning &amp; Testing Workflow (8 Steps)
            </h2>
            <p className="text-xs text-slate-500">
              Follow these 8 steps on every roadmap day to learn systematically and verify mastery via Practice Tests.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("video-learning")}
            className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
          >
            Browse All Telugu Video Classes
          </button>
        </div>
        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
          {WORKFLOW_STEPS_META.map((step) => (
            <li
              key={step.key}
              className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-slate-700 font-medium"
            >
              {step.label}
            </li>
          ))}
        </ol>
      </section>

      {/* Generator Controls */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
        <form onSubmit={handleGenerateDirectly} className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
            <div className="lg:col-span-5">
              <label
                htmlFor="roadmap-role"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Target Career Role
              </label>
              <input
                id="roadmap-role"
                type="text"
                maxLength={120}
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g., Data Analyst or Frontend Intern"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>

            <div className="lg:col-span-3">
              <label
                htmlFor="roadmap-daily-hours"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Daily Learning Time (hours/day)
              </label>
              <div className="relative">
                <Clock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="roadmap-daily-hours"
                  type="number"
                  min={0.5}
                  max={8}
                  step={0.5}
                  value={dailyHoursInput}
                  onChange={(e) => setDailyHoursInput(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2.5 text-sm text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                />
              </div>
            </div>

            <div className="lg:col-span-4 flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={stage === "loading-clarify" || stage === "loading-roadmap"}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 shadow-xs disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {stage === "loading-roadmap" ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>
                  {stage === "loading-roadmap"
                    ? "Building 30-Day Roadmap..."
                    : roadmap
                    ? "Regenerate 30-Day Roadmap"
                    : "Generate 30-Day Roadmap"}
                </span>
              </button>

              <button
                type="button"
                onClick={runClarifyStep}
                disabled={stage === "loading-clarify" || stage === "loading-roadmap"}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs font-semibold text-blue-700 hover:bg-blue-600 hover:text-white hover:border-blue-600 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {stage === "loading-clarify" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Target className="w-3.5 h-3.5" />
                )}
                <span>Customize with Questions</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span className="font-semibold text-slate-700">Daily study pace:</span>
            {DAILY_HOUR_PRESETS.map((hrs) => (
              <button
                key={hrs}
                type="button"
                onClick={() => setDailyHoursInput(hrs)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer tabular-nums ${
                  normalizedDailyHours === hrs
                    ? "bg-blue-600 text-white shadow-xs"
                    : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                }`}
              >
                {hrs} {hrs === 1 ? "hour" : "hours"}/day{hrs === 4 ? " (Default)" : ""}
              </button>
            ))}
          </div>

          <InlineSkillsEditor
            idPrefix="roadmap"
            label="Existing Skills"
            skills={skillsDraft}
            onChange={setSkillsDraft}
            helperText="Tailors Day 1–30 concepts, Telugu video lessons, and practice tests"
          />

          <div className="pt-2 border-t border-slate-100 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
            <span>
              <span className="font-semibold text-slate-800">Daily learning time: </span>
              <span className="tabular-nums">
                {formatMinutesAsHoursLabel(normalizedDailyMinutes)}
              </span>
              <span aria-hidden="true"> · </span>
              <span className="font-semibold text-slate-800">Total duration: </span>
              <span className="tabular-nums">30 days</span>
              <span aria-hidden="true"> · </span>
              <span className="font-semibold text-slate-800">Total planned learning time: </span>
              <span className="tabular-nums">{plannedTotalHours} hours</span>
              {missingSkillsList.length > 0 && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="font-semibold text-slate-800">Priority Gaps: </span>
                  {missingSkillsList.slice(0, 4).join(", ")}
                </>
              )}
            </span>
          </div>
        </form>

        {(stage === "loading-clarify" || stage === "loading-roadmap") && (
          <div className="flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-4 text-xs sm:text-sm text-blue-900">
            <Loader2 className="w-4 h-4 animate-spin text-blue-600 shrink-0" />
            <span>
              {stage === "loading-clarify"
                ? "Preparing schedule clarifying questions with Gemini AI..."
                : `Building your branch-specific 4-week, 30-day roadmap (${plannedTotalHours} total hours at ${formatMinutesAsHoursLabel(
                    normalizedDailyMinutes
                  )}/day)...`}
            </span>
          </div>
        )}

        {Boolean(error) && (
          <AiErrorFallbackCard
            error={error}
            loading={stage === "loading-clarify" || stage === "loading-roadmap"}
            onRetry={
              lastFailedStep === "roadmap"
                ? () =>
                    executeRoadmapGeneration(
                      questions.map((q) => ({
                        question: q.question,
                        answer: (answers[q.id] || "").trim() || "Not specified",
                      }))
                    )
                : lastFailedStep === "clarify"
                ? runClarifyStep
                : undefined
            }
          />
        )}

        {(stage === "clarifying" || stage === "loading-roadmap") && questions.length > 0 && (
          <div className="pt-5 border-t border-slate-200 space-y-5">
            <div>
              <h2 className="text-base font-semibold text-navy-950">
                Optional Schedule Clarifying Questions
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">{clarifyNote}</p>
            </div>

            <div className="space-y-4">
              {questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5"
                >
                  <p className="text-sm font-semibold text-slate-900">
                    {idx + 1}. {q.question}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {(q.suggestedOptions ?? []).map((opt) => {
                      const active = answers[q.id] === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                          className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? "bg-blue-600 text-white shadow-xs"
                              : "border border-slate-200 bg-white text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  <input
                    type="text"
                    aria-label={`Custom answer for: ${q.question}`}
                    value={answers[q.id] ?? ""}
                    onChange={(e) =>
                      setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                    }
                    placeholder={q.placeholder}
                    maxLength={400}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleGenerateWithClarifications}
                disabled={stage === "loading-roadmap"}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 shadow-xs disabled:opacity-60 cursor-pointer"
              >
                {stage === "loading-roadmap" ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Building 30-Day Plan...</span>
                  </>
                ) : (
                  <>
                    <Map className="w-4 h-4" />
                    <span>Create 30-Day Roadmap with Answers</span>
                  </>
                )}
              </button>
              {stage !== "loading-roadmap" && (
                <button
                  type="button"
                  onClick={() => setStage("idle")}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Active Roadmap */}
      {!roadmap && stage === "idle" ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 shadow-sm text-center space-y-3">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 mx-auto">
            <Map className="w-6 h-6" />
          </span>
          <h2 className="text-base font-semibold text-navy-950">
            No 30-Day Roadmap Generated Yet
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Your default plan covers{" "}
            <strong className="text-blue-700">
              {formatMinutesAsHoursLabel(normalizedDailyMinutes)}/day
            </strong>{" "}
            across <strong className="text-blue-700">30 days</strong> (
            <strong className="text-blue-700">{plannedTotalHours} hours total</strong>), connecting
            every day to Telugu video classes and practice tests. Click &ldquo;Generate 30-Day
            Roadmap&rdquo; above to begin.
          </p>
        </div>
      ) : null}

      {roadmap && (
        <div className="space-y-6">
          {roadmap.isFallback && (
            <div
              role="status"
              className="rounded-xl border border-amber-300 bg-amber-50 px-5 py-4 flex items-start gap-3"
            >
              <AlertTriangle className="w-4 h-4 text-amber-800 mt-0.5 shrink-0" />
              <div className="space-y-1">
                <p className="text-xs sm:text-sm font-semibold text-navy-950">
                  Branch-Specific Local 30-Day Roadmap
                </p>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {roadmap.fallbackNotice ||
                    "Generated a structured branch-based 30-day fallback plan locally because Gemini AI was temporarily unavailable or rate-limited."}
                </p>
              </div>
            </div>
          )}

          {/* Roadmap Progress Overview */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-slate-500 tabular-nums">
                  {roadmap.isFallback ? "Local Branch Plan" : "Gemini AI Career Roadmap"}
                  <span aria-hidden="true"> · </span>
                  {roadmap.targetRole}
                  <span aria-hidden="true"> · </span>
                  Daily learning time: {activeRoadmapDailyHoursLabel}
                  <span aria-hidden="true"> · </span>
                  Total duration: {totalDays} days
                  <span aria-hidden="true"> · </span>
                  Total planned learning time: {activeRoadmapPlannedHours} hours
                </p>
                <h2 className="text-xl font-bold text-navy-950 mt-0.5">{roadmap.title}</h2>
              </div>
              <div className="text-left sm:text-right shrink-0">
                <p className="text-lg font-bold text-navy-950 tabular-nums">
                  {completedDays.length} / {totalDays} Days
                </p>
                <p className="text-xs text-slate-500 tabular-nums">{completionPct}% completed</p>
              </div>
            </div>

            <div
              role="progressbar"
              aria-label="30-day roadmap completion progress"
              aria-valuenow={completionPct}
              aria-valuemin={0}
              aria-valuemax={100}
              className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden"
            >
              <div
                className="h-full bg-blue-600 transition-all duration-300"
                style={{ width: `${completionPct}%` }}
              />
            </div>

            <p className="text-sm text-slate-700 leading-relaxed">{roadmap.overview}</p>

            {/* Week Tabs */}
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-full sm:w-fit">
              <button
                type="button"
                onClick={() => setSelectedWeekTab("all")}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedWeekTab === "all"
                    ? "bg-white text-blue-700 font-semibold shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                All 30 Days
              </button>
              {roadmapWeeks.map((w) => {
                const daysList = Array.isArray(w.days) ? w.days : [];
                const weekDone = daysList.filter((d) => completedDays.includes(d.day)).length;
                return (
                  <button
                    key={w.weekNumber}
                    type="button"
                    onClick={() => setSelectedWeekTab(w.weekNumber)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                      selectedWeekTab === w.weekNumber
                        ? "bg-white text-blue-700 font-semibold shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Week {w.weekNumber} ({weekDone}/{daysList.length})
                  </button>
                );
              })}
            </div>
          </section>

          {/* Week Milestones & Daily Tasks */}
          <div className="space-y-6">
            {visibleWeeks.map((week) => (
              <section
                key={week.weekNumber}
                className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
              >
                <div className="bg-blue-50/70 border-b border-blue-100 px-6 py-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-lg font-bold text-navy-950">
                      Week {week.weekNumber}: {week.theme}
                    </h3>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-medium text-blue-700">
                        {(week.focusSkills ?? []).join(" · ")}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onStartDayPracticeTest({
                            topic: `${week.theme} (${(week.focusSkills ?? [])[0] ?? profile.branch})`,
                            branch: profile.branch,
                            roadmapDay: week.days?.[0]?.day ?? 1,
                            weekNumber: week.weekNumber,
                            difficulty: week.weekNumber >= 3 ? "Intermediate" : "Beginner",
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-colors cursor-pointer"
                      >
                        <ClipboardCheck className="w-3.5 h-3.5" />
                        <span>Week {week.weekNumber} Assessment</span>
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-slate-700">
                    <span className="font-semibold text-blue-800">Measurable Weekly Goal: </span>
                    {week.measurableGoal}
                  </p>
                </div>

                <div className="divide-y divide-slate-100">
                  {(week.days ?? []).map((dayTask) => {
                    const done = completedDays.includes(dayTask.day);
                    const checkboxId = `roadmap-day-check-${dayTask.day}`;
                    const effectiveDayMinutes =
                      dayTask.estimatedMinutes || activeRoadmapDailyMinutes;
                    const blocks =
                      Array.isArray(dayTask.timeBreakdown) && dayTask.timeBreakdown.length > 0
                        ? dayTask.timeBreakdown
                        : buildDailyTimeBreakdown({
                            title: dayTask.title,
                            action: dayTask.action,
                            category: dayTask.category,
                            dailyMinutes: effectiveDayMinutes,
                            role: roadmap.targetRole || profile.targetRole,
                            branch: profile.branch,
                          });

                    const recommendedLesson =
                      dayTask.recommendedLesson ??
                      findRecommendedLessonForTopic(dayTask.title, profile.branch);
                    const directLessonUrl =
                      recommendedLesson.verifiedVideoUrl || recommendedLesson.verifiedPlaylistUrl;
                    const embedLessonUrl = toSafeYouTubeEmbedUrl(directLessonUrl);

                    const objectives =
                      Array.isArray(dayTask.learningObjectives) &&
                      dayTask.learningObjectives.length > 0
                        ? dayTask.learningObjectives
                        : [
                            `Understand core principles and workflow for ${dayTask.title}.`,
                            `Connect ${dayTask.title} directly to ${roadmap.targetRole} tasks.`,
                          ];

                    const concepts =
                      Array.isArray(dayTask.importantConcepts) &&
                      dayTask.importantConcepts.length > 0
                        ? dayTask.importantConcepts
                        : [
                            `Core terminology & fundamentals of ${dayTask.title}`,
                            `Common mistakes and edge cases`,
                          ];

                    const practicalExercise = dayTask.practicalExercise || dayTask.action;
                    const wf = dayWorkflows[dayTask.day];
                    const isWorkspaceOpen = activeLessonDay === dayTask.day;

                    return (
                      <div
                        key={dayTask.day}
                        className={`px-6 py-5 flex flex-col gap-4 transition-colors ${
                          done ? "bg-slate-50/70" : "bg-white"
                        }`}
                      >
                        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                          <div className="flex items-start gap-3.5 flex-1">
                            <input
                              id={checkboxId}
                              type="checkbox"
                              checked={done}
                              onChange={() => onToggleDay(dayTask.day)}
                              aria-label={`Mark Day ${dayTask.day}: ${dayTask.title} as ${
                                done ? "incomplete" : "complete"
                              }`}
                              className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600 shrink-0 cursor-pointer accent-blue-600"
                            />

                            <div className="space-y-2 flex-1">
                              <label htmlFor={checkboxId} className="block space-y-1 cursor-pointer">
                                <p className="text-xs font-medium text-slate-500 tabular-nums">
                                  Day {dayTask.day} · {dayTask.category} ·{" "}
                                  {formatMinutesAsHoursLabel(effectiveDayMinutes)} (
                                  {effectiveDayMinutes} min)
                                </p>
                                <h4
                                  className={`text-sm sm:text-base font-bold ${
                                    done ? "line-through text-slate-400" : "text-navy-950"
                                  }`}
                                >
                                  Today&apos;s Learning Topic: {dayTask.title}
                                </h4>
                              </label>

                              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                                <span className="font-semibold text-slate-900">
                                  Recommended Telugu Lesson:{" "}
                                </span>
                                {recommendedLesson.hasVerifiedLink ? (
                                  <span>
                                    {recommendedLesson.lessonTitle} —{" "}
                                    <span className="font-semibold text-blue-700">
                                      {recommendedLesson.channelName}
                                    </span>
                                  </span>
                                ) : (
                                  <span className="text-amber-800">
                                    No recommended Telugu video added yet for this core topic (use
                                    YouTube search inside Watch Lesson).
                                  </span>
                                )}
                              </p>

                              {/* Structured Day Details: Objectives, Important Concepts, Practical Exercise */}
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1 text-xs">
                                <div className="rounded-xl border border-blue-100 bg-blue-50/45 p-3 space-y-1">
                                  <p className="font-semibold text-blue-900 flex items-center gap-1.5">
                                    <BookOpen className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                                    <span>Learning Objectives</span>
                                  </p>
                                  <ul className="list-disc pl-4 text-slate-700 space-y-0.5">
                                    {objectives.map((obj, idx) => (
                                      <li key={idx}>{obj}</li>
                                    ))}
                                  </ul>
                                </div>

                                <div className="rounded-xl border border-indigo-100 bg-indigo-50/45 p-3 space-y-1">
                                  <p className="font-semibold text-indigo-900 flex items-center gap-1.5">
                                    <Lightbulb className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                    <span>Important Concepts to Understand</span>
                                  </p>
                                  <ul className="list-disc pl-4 text-slate-700 space-y-0.5">
                                    {concepts.map((c, idx) => (
                                      <li key={idx}>{c}</li>
                                    ))}
                                  </ul>
                                </div>

                                <div className="rounded-xl border border-emerald-100 bg-emerald-50/45 p-3 space-y-1">
                                  <p className="font-semibold text-emerald-900 flex items-center gap-1.5">
                                    <Target className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                    <span>Practical Exercise</span>
                                  </p>
                                  <p className="text-slate-700 leading-relaxed">
                                    {practicalExercise}
                                  </p>
                                  <p className="text-[11px] text-slate-500 pt-1">
                                    Outcome: {dayTask.measurableOutcome}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Day Action Buttons: Watch Lesson, Practice Test, Mark Completed, Send to Focus */}
                          <div className="flex flex-wrap lg:flex-col items-stretch lg:items-end gap-2 shrink-0 pl-7 lg:pl-0">
                            <button
                              type="button"
                              onClick={() => handleWatchLesson(dayTask)}
                              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs whitespace-nowrap cursor-pointer"
                            >
                              <Play className="w-3.5 h-3.5" />
                              <span>{isWorkspaceOpen ? "Hide Lesson" : "Watch Lesson"}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                onUpdateDayWorkflowStep(dayTask.day, { step6TookTest: true });
                                onStartDayPracticeTest({
                                  topic: dayTask.title,
                                  branch: profile.branch,
                                  roadmapDay: dayTask.day,
                                  weekNumber: week.weekNumber,
                                  difficulty:
                                    week.weekNumber <= 1
                                      ? "Beginner"
                                      : week.weekNumber <= 3
                                      ? "Intermediate"
                                      : "Advanced",
                                });
                              }}
                              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <ClipboardCheck className="w-3.5 h-3.5" />
                              <span>Practice Test</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => onToggleDay(dayTask.day)}
                              className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                                done
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                  : "border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
                              }`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{done ? "Completed" : "Mark as Completed"}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleSendToFocus(dayTask)}
                              className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                                focusTasks.some(
                                  (t) => t.source === "roadmap" && t.roadmapDay === dayTask.day
                                )
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                  : "border-slate-200 bg-white text-blue-700 hover:bg-blue-50"
                              }`}
                            >
                              <ListPlus className="w-3.5 h-3.5" />
                              <span>
                                {focusTasks.some(
                                  (t) => t.source === "roadmap" && t.roadmapDay === dayTask.day
                                )
                                  ? "In Focus"
                                  : "Send to Focus"}
                              </span>
                            </button>

                            {onScheduleStudyReminder && (
                              <button
                                type="button"
                                onClick={() =>
                                  void onScheduleStudyReminder(
                                    `Day ${dayTask.day}: ${dayTask.title}`,
                                    "roadmap"
                                  )
                                }
                                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100 transition-colors whitespace-nowrap cursor-pointer"
                              >
                                <Clock className="w-3.5 h-3.5" />
                                <span>Set Reminder</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Interactive Watch Lesson + 8-Step Workflow Panel */}
                        {isWorkspaceOpen && (
                          <div className="ml-7 rounded-xl border border-blue-200 bg-blue-50/40 p-4 space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <h5 className="text-sm font-bold text-navy-950">
                                  Day {dayTask.day} Guided Lesson &amp; 8-Step Checklist
                                </h5>
                                <p className="text-xs text-slate-600">
                                  {recommendedLesson.availabilityNote}
                                </p>
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <a
                                  href={
                                    directLessonUrl ||
                                    recommendedLesson.searchUrl ||
                                    recommendedLesson.channelUrl
                                  }
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() =>
                                    onUpdateDayWorkflowStep(dayTask.day, {
                                      step3WatchedVideo: true,
                                    })
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                                >
                                  <span>
                                    {directLessonUrl
                                      ? "Open Video on YouTube"
                                      : recommendedLesson.hasVerifiedLink
                                      ? `Search on ${recommendedLesson.channelName}`
                                      : "Search Telugu Lectures on YouTube"}
                                  </span>
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              </div>
                            </div>

                            {embedLessonUrl ? (
                              <div className="aspect-video w-full max-w-2xl rounded-lg overflow-hidden border border-slate-200 bg-slate-950">
                                <iframe
                                  src={embedLessonUrl}
                                  title={`Day ${dayTask.day} Telugu Lesson: ${dayTask.title}`}
                                  className="w-full h-full border-0"
                                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                  allowFullScreen
                                  referrerPolicy="strict-origin-when-cross-origin"
                                />
                              </div>
                            ) : (
                              <div className="rounded-lg border border-slate-200 bg-white p-3.5 text-xs text-slate-600">
                                {recommendedLesson.hasVerifiedLink
                                  ? `Use the YouTube link above to open ${recommendedLesson.channelName}'s lessons for "${recommendedLesson.lessonTitle}", or open Telugu Video Classes to attach a direct playlist link for embedded playback.`
                                  : "No recommended Telugu video added yet for this topic. Search Telugu lectures on YouTube via the button above or attach a verified link in Telugu Video Classes."}
                              </div>
                            )}

                            <div className="space-y-2">
                              <p className="text-xs font-semibold text-navy-950">
                                Track Today&apos;s 8-Step Learning Workflow
                              </p>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {WORKFLOW_STEPS_META.map((step) => {
                                  const checked =
                                    step.key === "step8MarkedCompleted"
                                      ? done
                                      : Boolean(wf?.[step.key]);
                                  return (
                                    <label
                                      key={step.key}
                                      className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 cursor-pointer hover:bg-slate-50"
                                    >
                                      <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() => {
                                          if (step.key === "step8MarkedCompleted") {
                                            onToggleDay(dayTask.day);
                                          } else {
                                            onUpdateDayWorkflowStep(dayTask.day, {
                                              [step.key]: !checked,
                                            });
                                          }
                                        }}
                                        className="h-3.5 w-3.5 rounded border-slate-300 accent-blue-600"
                                      />
                                      <span className={checked ? "line-through text-slate-400" : ""}>
                                        {step.label}
                                      </span>
                                    </label>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* 4-Block Daily Schedule Breakdown */}
                        <div className="pl-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                          {blocks.map((block, bIdx) => (
                            <div
                              key={`${dayTask.day}-block-${bIdx}`}
                              className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3 space-y-1"
                            >
                              <p className="text-xs font-semibold text-blue-700 tabular-nums">
                                {formatMinutesAsHoursLabel(block.minutes)} · {block.label}
                              </p>
                              <p className="text-xs text-slate-600 leading-relaxed">
                                {block.task}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>

          <p className="text-xs text-slate-500 px-1">{roadmap.disclaimer}</p>
        </div>
      )}
    </div>
  );
};
