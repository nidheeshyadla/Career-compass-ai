import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Code2,
  Loader2,
  Play,
  RotateCcw,
  Sparkles,
  XCircle,
} from "lucide-react";
import { AiErrorFallbackCard } from "./AiErrorFallbackCard";
import { buildCuratedPracticeTest, evaluatePracticeTest } from "../data/practiceTests";
import { getVideoCategoryForBranch } from "../data/teluguLearning";
import { generatePracticeTest } from "../services/api";
import type {
  CareerProfile,
  PracticeTestSet,
  PracticeTestType,
  TestAttemptRecord,
  TestDifficulty,
} from "../types";

export interface PracticeTestLaunchRequest {
  topic: string;
  branch: string;
  testType?: PracticeTestType;
  difficulty?: TestDifficulty;
  roadmapDay?: number;
  weekNumber?: number;
  reviewAttemptId?: string;
  nonce: number;
}

interface PracticeTestsPageProps {
  profile: CareerProfile;
  testHistory: TestAttemptRecord[];
  launchRequest?: PracticeTestLaunchRequest | null;
  onClearLaunchRequest?: () => void;
  onSubmitAttempt: (attempt: TestAttemptRecord) => void;
}

const TEST_TYPES: Array<{ id: PracticeTestType; label: string; description: string }> = [
  { id: "daily", label: "Daily Practice Test", description: "Aligned to a single study day & topic" },
  { id: "topic", label: "Topic-Wise Quiz", description: "Focused check on one selected topic" },
  { id: "branch", label: "Branch-Wise Test", description: "Mixed core fundamentals for your branch" },
  { id: "weekly", label: "Weekly Assessment", description: "Cumulative check for Weeks 1–4" },
  { id: "monthly", label: "Monthly 30-Day Assessment", description: "Full 30-day capstone evaluation" },
  { id: "coding", label: "Coding Challenge", description: "Hands-on code editor with sample test cases" },
  {
    id: "numerical",
    label: "Numerical & Conceptual",
    description: "Calculations & formulas for core engineering",
  },
];

const DIFFICULTIES: TestDifficulty[] = ["Beginner", "Intermediate", "Advanced"];

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${secs.toString().padStart(2, "0")}s`;
}

export const PracticeTestsPage: React.FC<PracticeTestsPageProps> = ({
  profile,
  testHistory,
  launchRequest,
  onClearLaunchRequest,
  onSubmitAttempt,
}) => {
  const branchCategory = useMemo(
    () => getVideoCategoryForBranch(profile.branch),
    [profile.branch]
  );

  const [testType, setTestType] = useState<PracticeTestType>("daily");
  const [difficulty, setDifficulty] = useState<TestDifficulty>("Beginner");
  const [selectedTopic, setSelectedTopic] = useState<string>(
    branchCategory.topics[0]?.topic ?? "Core Foundations"
  );
  const [selectedWeek, setSelectedWeek] = useState<number>(1);
  const [selectedDay, setSelectedDay] = useState<number | undefined>(undefined);

  const [activeTest, setActiveTest] = useState<PracticeTestSet | null>(null);
  const [responses, setResponses] = useState<
    Record<string, { selectedOptionIndex?: number; textResponse?: string }>
  >({});
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [submittedAttempt, setSubmittedAttempt] = useState<TestAttemptRecord | null>(null);
  const [showIncorrectOnly, setShowIncorrectOnly] = useState(false);

  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<unknown>(null);

  useEffect(() => {
    if (!branchCategory.topics.some((t) => t.topic === selectedTopic) && !launchRequest?.topic) {
      setSelectedTopic(branchCategory.topics[0]?.topic ?? "Core Foundations");
    }
  }, [branchCategory, selectedTopic, launchRequest]);

  useEffect(() => {
    if (!launchRequest) return;

    if (launchRequest.reviewAttemptId) {
      const found = testHistory.find((h) => h.id === launchRequest.reviewAttemptId);
      if (found) {
        setSubmittedAttempt(found);
        setActiveTest({
          id: found.testId,
          title: found.testTitle,
          topic: found.topic,
          branch: found.branch,
          testType: found.testType,
          difficulty: found.difficulty,
          roadmapDay: found.roadmapDay,
          weekNumber: found.weekNumber,
          questions: found.questionsSnapshot,
        });
        setShowIncorrectOnly(false);
        return;
      }
    }

    const nextType: PracticeTestType =
      launchRequest.testType ?? (launchRequest.weekNumber && !launchRequest.roadmapDay ? "weekly" : "daily");
    const nextDiff: TestDifficulty = launchRequest.difficulty ?? "Beginner";
    const nextTopic = launchRequest.topic || branchCategory.topics[0]?.topic || "Core Foundations";

    setTestType(nextType);
    setDifficulty(nextDiff);
    setSelectedTopic(nextTopic);
    if (launchRequest.weekNumber) setSelectedWeek(launchRequest.weekNumber);
    setSelectedDay(launchRequest.roadmapDay);

    const curated = buildCuratedPracticeTest({
      branch: launchRequest.branch || profile.branch,
      topic: nextTopic,
      testType: nextType,
      difficulty: nextDiff,
      roadmapDay: launchRequest.roadmapDay,
      weekNumber: launchRequest.weekNumber,
    });
    startLoadedTest(curated);
  }, [launchRequest]); // eslint-disable-line react-hooks/exhaustive-deps

  // Live timer while test is running
  useEffect(() => {
    if (!activeTest || submittedAttempt) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeTest, submittedAttempt]);

  const startLoadedTest = (test: PracticeTestSet) => {
    const initialResponses: Record<string, { selectedOptionIndex?: number; textResponse?: string }> =
      {};
    test.questions.forEach((q) => {
      if (q.questionType === "coding" && q.starterCode) {
        initialResponses[q.id] = { textResponse: q.starterCode };
      }
    });
    setActiveTest(test);
    setResponses(initialResponses);
    setElapsedSeconds(0);
    setSubmittedAttempt(null);
    setShowIncorrectOnly(false);
    setAiError(null);
  };

  const handleStartCuratedTest = () => {
    if (onClearLaunchRequest) onClearLaunchRequest();
    const curated = buildCuratedPracticeTest({
      branch: profile.branch,
      topic: selectedTopic,
      testType,
      difficulty,
      roadmapDay: testType === "daily" ? selectedDay : undefined,
      weekNumber: testType === "weekly" ? selectedWeek : undefined,
    });
    startLoadedTest(curated);
  };

  const handleGenerateAiTest = async () => {
    if (loadingAi) return;
    setLoadingAi(true);
    setAiError(null);
    try {
      const aiTest = await generatePracticeTest({
        branch: profile.branch,
        topic: selectedTopic,
        testType,
        difficulty,
        roadmapDay: testType === "daily" ? selectedDay : undefined,
        weekNumber: testType === "weekly" ? selectedWeek : undefined,
      });
      startLoadedTest(aiTest);
    } catch (err) {
      setAiError(err);
      // Graceful curated fallback if AI is rate-limited
      const curated = buildCuratedPracticeTest({
        branch: profile.branch,
        topic: selectedTopic,
        testType,
        difficulty,
        roadmapDay: testType === "daily" ? selectedDay : undefined,
        weekNumber: testType === "weekly" ? selectedWeek : undefined,
      });
      startLoadedTest(curated);
    } finally {
      setLoadingAi(false);
    }
  };

  const handleSubmitCurrentTest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTest) return;

    const result = evaluatePracticeTest({
      test: activeTest,
      responses,
    });

    const record: TestAttemptRecord = {
      id: `attempt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      testId: activeTest.id,
      testTitle: activeTest.title,
      topic: activeTest.topic,
      branch: activeTest.branch,
      testType: activeTest.testType,
      difficulty: activeTest.difficulty,
      roadmapDay: activeTest.roadmapDay,
      weekNumber: activeTest.weekNumber,
      score: result.score,
      totalQuestions: result.totalQuestions,
      percentage: result.percentage,
      timeTakenSeconds: Math.max(1, elapsedSeconds),
      completedAt: new Date().toISOString(),
      answers: result.answers,
      questionsSnapshot: activeTest.questions,
    };

    onSubmitAttempt(record);
    setSubmittedAttempt(record);
  };

  const handleRetryActiveTest = () => {
    if (!activeTest) return;
    startLoadedTest(activeTest);
  };

  const handleRetakeHistoryItem = (item: TestAttemptRecord) => {
    const test: PracticeTestSet = {
      id: item.testId,
      title: item.testTitle,
      topic: item.topic,
      branch: item.branch,
      testType: item.testType,
      difficulty: item.difficulty,
      roadmapDay: item.roadmapDay,
      weekNumber: item.weekNumber,
      questions: item.questionsSnapshot,
    };
    startLoadedTest(test);
  };

  const handleReviewHistoryItem = (item: TestAttemptRecord) => {
    setSubmittedAttempt(item);
    setActiveTest({
      id: item.testId,
      title: item.testTitle,
      topic: item.topic,
      branch: item.branch,
      testType: item.testType,
      difficulty: item.difficulty,
      roadmapDay: item.roadmapDay,
      weekNumber: item.weekNumber,
      questions: item.questionsSnapshot,
    });
    setShowIncorrectOnly(false);
  };

  const visibleReviewAnswers = useMemo(() => {
    if (!submittedAttempt) return [];
    if (!showIncorrectOnly) return submittedAttempt.answers;
    return submittedAttempt.answers.filter((a) => !a.isCorrect);
  }, [submittedAttempt, showIncorrectOnly]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 shadow-xs">
            <ClipboardCheck className="w-5 h-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-navy-950">My Practice Tests</h1>
            <p className="text-sm text-slate-600 mt-1">
              Verify understanding for{" "}
              <strong className="font-semibold text-blue-700">{profile.branch}</strong> with daily,
              topic-wise, branch-wise, weekly, monthly, coding, and numerical assessments. Score{" "}
              <strong className="text-blue-700">70%+</strong> to mark a topic as mastered.
            </p>
          </div>
        </div>
        <div className="rounded-xl border border-blue-100 bg-blue-50/70 px-3.5 py-2 text-xs text-slate-700 tabular-nums shrink-0">
          <strong className="text-blue-800">{testHistory.length}</strong> tests recorded
        </div>
      </div>

      {/* Test Builder Controls */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-700">1. Select Practice Test Format</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {TEST_TYPES.map((t) => {
              const active = testType === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTestType(t.id)}
                  className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                    active
                      ? "border-blue-600 bg-blue-600 text-white shadow-xs"
                      : "border-slate-200 bg-slate-50/70 text-slate-800 hover:bg-blue-50/60 hover:border-blue-200"
                  }`}
                >
                  <p className="text-xs font-semibold">{t.label}</p>
                  <p
                    className={`text-[11px] mt-0.5 ${
                      active ? "text-blue-100" : "text-slate-500"
                    }`}
                  >
                    {t.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-5">
            <label
              htmlFor="practice-topic-select"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              2. Topic ({branchCategory.title})
            </label>
            <input
              id="practice-topic-select"
              type="text"
              list="branch-topic-suggestions"
              value={selectedTopic}
              onChange={(e) => setSelectedTopic(e.target.value)}
              placeholder="Choose or type a topic..."
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
            <datalist id="branch-topic-suggestions">
              {branchCategory.topics.map((t) => (
                <option key={t.id} value={t.topic} />
              ))}
            </datalist>
          </div>

          <div className="md:col-span-3">
            <p className="block text-xs font-semibold text-slate-700 mb-1.5">3. Difficulty Level</p>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
              {DIFFICULTIES.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setDifficulty(lvl)}
                  className={`rounded-md py-2 text-xs font-medium transition-colors cursor-pointer ${
                    difficulty === lvl
                      ? "bg-white text-blue-700 shadow-sm font-semibold"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          {testType === "weekly" && (
            <div className="md:col-span-2">
              <label
                htmlFor="practice-week-select"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Week Number
              </label>
              <select
                id="practice-week-select"
                value={selectedWeek}
                onChange={(e) => setSelectedWeek(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900"
              >
                <option value={1}>Week 1</option>
                <option value={2}>Week 2</option>
                <option value={3}>Week 3</option>
                <option value={4}>Week 4</option>
              </select>
            </div>
          )}

          <div
            className={`${
              testType === "weekly" ? "md:col-span-2" : "md:col-span-4"
            } flex flex-wrap gap-2`}
          >
            <button
              type="button"
              onClick={handleStartCuratedTest}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-blue-700 shadow-xs cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4" />
              <span>Start Curated Test</span>
            </button>

            <button
              type="button"
              onClick={handleGenerateAiTest}
              disabled={loadingAi}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs sm:text-sm font-semibold text-blue-700 hover:bg-blue-600 hover:text-white hover:border-blue-600 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              {loadingAi ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>{loadingAi ? "Generating..." : "AI Fresh Questions"}</span>
            </button>
          </div>
        </div>

        {/* Quick Topic Chips (Branch-Matched) */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-semibold text-slate-600 mr-1">Branch Topics:</span>
          {branchCategory.topics.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelectedTopic(t.topic)}
              className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                selectedTopic === t.topic
                  ? "bg-blue-600 text-white font-medium shadow-xs"
                  : "bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-blue-700"
              }`}
            >
              {t.topic}
            </button>
          ))}
        </div>

        {Boolean(aiError) && (
          <AiErrorFallbackCard error={aiError} loading={loadingAi} onRetry={handleGenerateAiTest} />
        )}
      </section>

      {/* Active Test Runner OR Result Summary */}
      {activeTest && !submittedAttempt && (
        <section
          aria-label="Active Practice Test"
          className="rounded-2xl border border-blue-200 bg-white shadow-sm overflow-hidden"
        >
          <div className="bg-navy-950 text-white px-6 py-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-slate-300">
                {activeTest.branch} · {activeTest.difficulty} ·{" "}
                {activeTest.generatedBy === "gemini" ? "Gemini AI Set" : "Curated Branch Bank"}
              </p>
              <h2 className="text-lg font-bold">{activeTest.title}</h2>
            </div>
            <div className="flex items-center gap-4 text-xs sm:text-sm tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-slate-300" />
                <span>Time: {formatDuration(elapsedSeconds)}</span>
              </span>
              <span>{activeTest.questions.length} Questions</span>
            </div>
          </div>

          <form onSubmit={handleSubmitCurrentTest} className="p-6 space-y-6">
            {activeTest.questions.map((q, idx) => {
              const resp = responses[q.id] ?? {};
              return (
                <div
                  key={q.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/50 p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-blue-700 uppercase tracking-wide">
                      Question {idx + 1} ·{" "}
                      {q.questionType === "coding"
                        ? "Coding Challenge"
                        : q.questionType === "numerical"
                        ? "Numerical Exercise"
                        : "Multiple Choice"}
                    </span>
                  </div>

                  <p className="text-sm sm:text-base font-medium text-slate-900 leading-relaxed">
                    {q.prompt}
                  </p>

                  {q.questionType === "mcq" && Array.isArray(q.options) && (
                    <div className="space-y-2 pt-1">
                      {q.options.map((opt, optIdx) => {
                        const selected = resp.selectedOptionIndex === optIdx;
                        return (
                          <label
                            key={optIdx}
                            className={`flex items-start gap-3 rounded-lg border p-3 text-xs sm:text-sm cursor-pointer transition-colors ${
                              selected
                                ? "border-blue-600 bg-blue-50 text-blue-950 font-medium"
                                : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                            }`}
                          >
                            <input
                              type="radio"
                              name={`question-${q.id}`}
                              checked={selected}
                              onChange={() =>
                                setResponses((prev) => ({
                                  ...prev,
                                  [q.id]: { ...prev[q.id], selectedOptionIndex: optIdx },
                                }))
                              }
                              className="mt-0.5 accent-blue-600"
                            />
                            <span>{opt}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {q.questionType === "numerical" && (
                    <div className="space-y-1.5 pt-1">
                      <label
                        htmlFor={`num-${q.id}`}
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Your Numerical Answer
                      </label>
                      <input
                        id={`num-${q.id}`}
                        type="text"
                        value={resp.textResponse ?? ""}
                        onChange={(e) =>
                          setResponses((prev) => ({
                            ...prev,
                            [q.id]: { ...prev[q.id], textResponse: e.target.value },
                          }))
                        }
                        placeholder="Enter exact numerical value (e.g., 24 or 0.5)"
                        className="w-full max-w-xs rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  )}

                  {q.questionType === "coding" && (
                    <div className="space-y-3 pt-1">
                      {q.testCases && q.testCases.length > 0 && (
                        <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-1.5 text-xs">
                          <p className="font-semibold text-navy-950 flex items-center gap-1.5">
                            <Code2 className="w-3.5 h-3.5" />
                            <span>Sample Test Cases</span>
                          </p>
                          {q.testCases.map((tc, tIdx) => (
                            <p key={tIdx} className="font-mono text-slate-700">
                              Input: {tc.input} → Expected: {tc.expectedOutput}
                            </p>
                          ))}
                        </div>
                      )}
                      <div>
                        <label
                          htmlFor={`code-${q.id}`}
                          className="block text-xs font-semibold text-slate-700 mb-1"
                        >
                          Code Solution
                        </label>
                        <textarea
                          id={`code-${q.id}`}
                          rows={6}
                          value={resp.textResponse ?? q.starterCode ?? ""}
                          onChange={(e) =>
                            setResponses((prev) => ({
                              ...prev,
                              [q.id]: { ...prev[q.id], textResponse: e.target.value },
                            }))
                          }
                          className="w-full rounded-lg border border-slate-300 bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm p-3.5 focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
              <p className="text-xs text-slate-500">
                {activeTest.disclaimer || "Submit to view exact answers, explanations, and topic mastery status."}
              </p>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 shadow-xs cursor-pointer"
              >
                <ClipboardCheck className="w-4 h-4" />
                <span>Submit &amp; Check Answers</span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Results & Answer Explanations */}
      {submittedAttempt && (
        <section
          aria-label="Practice Test Results"
          className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
        >
          <div
            className={`px-6 py-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              submittedAttempt.percentage >= 70 ? "bg-emerald-50/70" : "bg-amber-50/70"
            }`}
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                {submittedAttempt.percentage >= 70 ? (
                  <Award className="w-5 h-5 text-emerald-700" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-amber-700" />
                )}
                <h2 className="text-lg font-bold text-navy-950">{submittedAttempt.testTitle}</h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-700">
                {submittedAttempt.percentage >= 70
                  ? `Topic Mastered (${submittedAttempt.topic}) — Score meets the 70% mastery threshold.`
                  : `Added to Topics Needing Revision (${submittedAttempt.topic}) — Review incorrect explanations below and retry to achieve 70%+.`}
              </p>
            </div>

            <div className="flex items-center gap-6 shrink-0 tabular-nums">
              <div>
                <p className="text-xs text-slate-500">Score</p>
                <p className="text-xl font-bold text-navy-950">
                  {submittedAttempt.score} / {submittedAttempt.totalQuestions}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Percentage</p>
                <p className="text-xl font-bold text-navy-950">{submittedAttempt.percentage}%</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Time Taken</p>
                <p className="text-base font-semibold text-navy-950">
                  {formatDuration(submittedAttempt.timeTakenSeconds)}
                </p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowIncorrectOnly((v) => !v)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    showIncorrectOnly
                      ? "border-blue-600 bg-blue-600 text-white shadow-xs"
                      : "border-slate-300 bg-white text-slate-800 hover:bg-blue-50"
                  }`}
                >
                  {showIncorrectOnly ? "Showing Incorrect Only" : "Review Incorrect Answers Only"}
                </button>
              </div>

              <button
                type="button"
                onClick={handleRetryActiveTest}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Retry Test</span>
              </button>
            </div>

            {visibleReviewAnswers.length === 0 ? (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900">
                All questions were answered correctly in this attempt.
              </div>
            ) : (
              <div className="space-y-4">
                {visibleReviewAnswers.map((ans, idx) => (
                  <div
                    key={ans.questionId}
                    className={`rounded-xl border p-4 space-y-2 ${
                      ans.isCorrect
                        ? "border-emerald-200 bg-emerald-50/40"
                        : "border-red-200 bg-red-50/40"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-semibold text-slate-900">
                        {idx + 1}. {ans.prompt}
                      </p>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                          ans.isCorrect ? "text-emerald-800" : "text-red-800"
                        }`}
                      >
                        {ans.isCorrect ? (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Correct</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-4 h-4" />
                            <span>Incorrect</span>
                          </>
                        )}
                      </span>
                    </div>

                    <div className="text-xs text-slate-700 space-y-1">
                      <p>
                        <strong className="text-slate-900">Correct Answer / Reference: </strong>
                        <span className="font-mono whitespace-pre-wrap">{ans.correctDisplay}</span>
                      </p>
                      <p>
                        <strong className="text-slate-900">Explanation: </strong>
                        {ans.explanation}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Persisted Test History */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-semibold text-navy-950">Persisted Test History</h2>
            <p className="text-xs text-slate-500">
              Review explanations from past attempts or retake assessments to improve mastery.
            </p>
          </div>
        </div>

        {testHistory.length === 0 ? (
          <p className="text-sm text-slate-600 py-4 text-center">
            No practice tests attempted yet. Select a topic and click &ldquo;Start Curated Test&rdquo; above.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {testHistory.slice(0, 12).map((item) => (
              <div
                key={item.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-0.5 min-w-0">
                  <p className="text-sm font-semibold text-navy-950 truncate">{item.testTitle}</p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {item.branch} · {item.difficulty} · {item.score}/{item.totalQuestions} (
                    <strong
                      className={
                        item.percentage >= 70 ? "text-emerald-700" : "text-amber-700"
                      }
                    >
                      {item.percentage}%
                    </strong>
                    ) · {formatDuration(item.timeTakenSeconds)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleReviewHistoryItem(item)}
                    className="rounded-lg border border-blue-200 bg-blue-50/50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer"
                  >
                    Review Explanations
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRetakeHistoryItem(item)}
                    className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs cursor-pointer"
                  >
                    Retake
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
