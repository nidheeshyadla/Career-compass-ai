import React from "react";
import { Award, BookOpenCheck, ClipboardCheck, RotateCcw, TrendingUp } from "lucide-react";
import { computeLearningPerformanceSummary } from "../hooks/useCareerStore";
import type { NavPage, TestAttemptRecord } from "../types";

interface LearningPerformanceSectionProps {
  branch: string;
  completedLessons: string[];
  testHistory: TestAttemptRecord[];
  completedDays: number[];
  onNavigate: (page: NavPage) => void;
  onRetakeOrReviewTest: (params: {
    topic: string;
    branch: string;
    reviewAttemptId?: string;
  }) => void;
}

export const LearningPerformanceSection: React.FC<LearningPerformanceSectionProps> = ({
  branch,
  completedLessons,
  testHistory,
  completedDays,
  onNavigate,
  onRetakeOrReviewTest,
}) => {
  const stats = computeLearningPerformanceSummary({
    completedLessons,
    testHistory,
    completedDays,
    totalRoadmapDays: 30,
  });

  return (
    <section
      aria-label="Learning Performance Dashboard"
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-lg font-bold text-navy-950">Learning Performance Dashboard</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Tracks watched video lessons, practice test accuracy, weekly progress, and verified topic mastery (70%+ test score required; watching a video alone does not mark mastery).
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate("practice-tests")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs cursor-pointer"
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            <span>Open Practice Tests</span>
          </button>
        </div>
      </div>

      {/* Key Performance Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="rounded-xl border border-blue-100 bg-blue-50/55 p-4">
          <p className="text-xs font-medium text-blue-700">Total Lessons Completed</p>
          <p className="mt-1.5 text-2xl font-bold text-navy-950 tabular-nums">
            {stats.totalLessonsCompleted}
          </p>
          <p className="text-[11px] text-slate-600 mt-0.5">Video classes watched</p>
        </div>

        <div className="rounded-xl border border-indigo-100 bg-indigo-50/55 p-4">
          <p className="text-xs font-medium text-indigo-700">Practice Tests Attempted</p>
          <p className="mt-1.5 text-2xl font-bold text-navy-950 tabular-nums">
            {stats.practiceTestsAttempted}
          </p>
          <p className="text-[11px] text-slate-600 mt-0.5">Daily, topic &amp; weekly checks</p>
        </div>

        <div className="rounded-xl border border-sky-100 bg-sky-50/55 p-4">
          <p className="text-xs font-medium text-sky-700">Average Test Score</p>
          <p className="mt-1.5 text-2xl font-bold text-navy-950 tabular-nums">
            {stats.practiceTestsAttempted > 0 ? `${stats.averageTestScore}%` : "—"}
          </p>
          <p className="text-[11px] text-slate-600 mt-0.5">Across recorded tests</p>
        </div>

        <div className="rounded-xl border border-emerald-100 bg-emerald-50/55 p-4">
          <p className="text-xs font-medium text-emerald-700">Topics Mastered</p>
          <p className="mt-1.5 text-2xl font-bold text-emerald-800 tabular-nums">
            {stats.topicsMastered.length}
          </p>
          <p className="text-[11px] text-slate-600 mt-0.5">Verified via 70%+ test score</p>
        </div>

        <div className="rounded-xl border border-violet-100 bg-violet-50/55 p-4 col-span-2 lg:col-span-1">
          <p className="text-xs font-medium text-violet-700">Roadmap Completion</p>
          <p className="mt-1.5 text-2xl font-bold text-navy-950 tabular-nums">
            {stats.roadmapCompletionPct}%
          </p>
          <p className="text-[11px] text-slate-600 mt-0.5 tabular-nums">
            {completedDays.length} / 30 days completed
          </p>
        </div>
      </div>

      {/* Topics Mastered vs Topics Needing Revision */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-navy-950 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-emerald-700" />
              <span>Topics Mastered ({stats.topicsMastered.length})</span>
            </h3>
            <span className="text-[11px] text-slate-500">Test score &ge; 70%</span>
          </div>

          {stats.topicsMastered.length === 0 ? (
            <p className="text-xs text-slate-500 py-2">
              No topics verified as mastered yet. Pass a Practice Test with 70% or higher to earn topic mastery.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {stats.topicsMastered.map((item) => (
                <li
                  key={item.topic}
                  className="py-2 flex items-center justify-between gap-3 text-xs sm:text-sm"
                >
                  <span className="font-medium text-slate-800 truncate">{item.topic}</span>
                  <span className="font-semibold text-emerald-700 tabular-nums shrink-0">
                    {item.percentage}%
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-navy-950 flex items-center gap-1.5">
              <BookOpenCheck className="w-4 h-4 text-amber-700" />
              <span>Topics Needing Revision ({stats.topicsNeedingRevision.length})</span>
            </h3>
            <span className="text-[11px] text-slate-500">Test score &lt; 70%</span>
          </div>

          {stats.topicsNeedingRevision.length === 0 ? (
            <p className="text-xs text-slate-500 py-2">
              {stats.practiceTestsAttempted > 0
                ? "Great work — every tested topic currently meets mastery."
                : "Topics scoring under 70% will appear here with quick review and retake actions."}
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {stats.topicsNeedingRevision.map((item) => (
                <li
                  key={item.topic}
                  className="py-2 flex items-center justify-between gap-3 text-xs sm:text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 truncate">{item.topic}</p>
                    <p className="text-[11px] text-amber-700 tabular-nums">
                      Latest score: {item.percentage}%
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onRetakeOrReviewTest({
                          topic: item.topic,
                          branch,
                          reviewAttemptId: item.attemptId,
                        })
                      }
                      className="rounded-lg border border-blue-200 bg-blue-50/50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer"
                    >
                      Review Missed
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onRetakeOrReviewTest({
                          topic: item.topic,
                          branch,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Retake</span>
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Weekly Learning Progress */}
      <div className="space-y-2.5 pt-2 border-t border-slate-100">
        <h3 className="text-sm font-semibold text-navy-950 flex items-center gap-1.5">
          <TrendingUp className="w-4 h-4 text-blue-600" />
          <span>Weekly Learning Progress</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {stats.weeklyLearningProgress.map((wk) => {
            const pct = Math.round((wk.daysDone / wk.totalDays) * 100);
            return (
              <div
                key={wk.weekNumber}
                className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-navy-950">Week {wk.weekNumber}</span>
                  <span className="text-slate-600 tabular-nums">
                    {wk.daysDone}/{wk.totalDays} days
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full bg-blue-600 transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-600 tabular-nums">
                  Tests attempted: {wk.testsAttempted}
                  {wk.averageScore !== null ? ` · Avg score: ${wk.averageScore}%` : ""}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
