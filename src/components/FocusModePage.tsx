import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Circle,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Target,
  Trash2,
} from "lucide-react";
import type { CareerRoadmap, FocusTask, RoadmapDayTask } from "../types";

interface FocusModePageProps {
  tasks: FocusTask[];
  roadmap: CareerRoadmap | null;
  completedDays: number[];
  zenMode: boolean;
  onToggleZenMode: () => void;
  onAddTask: (task: Omit<FocusTask, "id" | "completed">) => void;
  onImportRoadmapDay: (dayTask: RoadmapDayTask) => void;
  onToggleTask: (id: string) => void;
  onRemoveTask: (id: string) => void;
}

const TIMER_PRESETS = [
  { label: "25 min Focus", seconds: 25 * 60 },
  { label: "45 min Deep Build", seconds: 45 * 60 },
  { label: "15 min Quick Review", seconds: 15 * 60 },
];

export const FocusModePage: React.FC<FocusModePageProps> = ({
  tasks,
  roadmap,
  completedDays,
  zenMode,
  onToggleZenMode,
  onAddTask,
  onImportRoadmapDay,
  onToggleTask,
  onRemoveTask,
}) => {
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState<FocusTask["category"]>("Skill");
  const [newMinutes, setNewMinutes] = useState(30);
  const [filter, setFilter] = useState<"all" | "pending" | "completed">("all");
  const [formError, setFormError] = useState<string | null>(null);

  // Focus Session Timer
  const [presetSeconds, setPresetSeconds] = useState(25 * 60);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!timerRunning) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerRunning]);

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  };

  const timerProgress = Math.round(((presetSeconds - secondsLeft) / presetSeconds) * 100);

  const completedCount = tasks.filter((t) => t.completed).length;
  const completionPct = tasks.length === 0 ? 0 : Math.round((completedCount / tasks.length) * 100);

  const nextRoadmapDay = useMemo(() => {
    if (!roadmap || !Array.isArray(roadmap.weeks)) return null;
    for (const week of roadmap.weeks) {
      for (const dayTask of week.days ?? []) {
        if (!completedDays.includes(dayTask.day)) {
          return dayTask;
        }
      }
    }
    return null;
  }, [roadmap, completedDays]);

  const isNextDayInFocus = nextRoadmapDay
    ? tasks.some((t) => t.source === "roadmap" && t.roadmapDay === nextRoadmapDay.day)
    : false;

  const filteredTasks = useMemo(() => {
    if (filter === "pending") return tasks.filter((t) => !t.completed);
    if (filter === "completed") return tasks.filter((t) => t.completed);
    return tasks;
  }, [tasks, filter]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newTitle.trim();
    if (clean.length < 2) {
      setFormError("Please enter a goal description (at least 2 characters).");
      return;
    }
    if (Number.isNaN(newMinutes) || newMinutes < 5 || newMinutes > 240) {
      setFormError("Estimated time must be between 5 and 240 minutes.");
      return;
    }
    setFormError(null);
    onAddTask({
      title: clean,
      category: newCategory,
      estimatedMinutes: newMinutes,
      source: "custom",
    });
    setNewTitle("");
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 border border-amber-100 shadow-xs">
            <Target className="w-5 h-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-navy-950">Focus Mode</h1>
            <p className="text-sm text-slate-600 mt-1">
              Distraction-free daily execution workspace. Zero feeds, zero ads—just your goals and
              timer.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleZenMode}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {zenMode ? (
            <>
              <Minimize2 className="w-3.5 h-3.5" />
              <span>Show Navigation</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Full Distraction-Free View</span>
            </>
          )}
        </button>
      </div>

      {/* Top Strip: Focus Session Timer + Daily Progress */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        <section className="md:col-span-7 rounded-xl border border-navy-900/15 bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 p-6 text-white space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-slate-300">Deep Work Timer</p>
              <p className="text-4xl font-bold font-mono tabular-nums tracking-tight mt-1">
                {formatTimer(secondsLeft)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTimerRunning((r) => !r)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-navy-950 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                {timerRunning ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>Start</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setSecondsLeft(presetSeconds);
                }}
                aria-label="Reset timer"
                className="inline-flex items-center gap-1 rounded-lg border border-white/25 bg-white/10 px-3 py-2 text-xs font-medium text-white hover:bg-white/15 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full bg-white transition-all duration-300"
              style={{ width: `${timerProgress}%` }}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {TIMER_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setPresetSeconds(p.seconds);
                  setSecondsLeft(p.seconds);
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  presetSeconds === p.seconds
                    ? "bg-white text-navy-950"
                    : "bg-white/10 text-slate-200 hover:bg-white/20"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </section>

        <section className="md:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">Daily Checklist Progress</p>
            <p className="text-3xl font-bold text-navy-950 tabular-nums mt-1">
              {completedCount} / {tasks.length}
            </p>
            <p className="text-xs text-slate-600 mt-1 tabular-nums">
              {completionPct}% of today&apos;s career goals completed
            </p>
          </div>

          <div className="space-y-3">
            <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-emerald-600 transition-all duration-300"
                style={{ width: `${completionPct}%` }}
              />
            </div>

            {nextRoadmapDay && (
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                <p className="text-xs text-slate-600 truncate">
                  Next Roadmap: Day {nextRoadmapDay.day} — {nextRoadmapDay.title}
                </p>
                <button
                  type="button"
                  disabled={isNextDayInFocus}
                  onClick={() => onImportRoadmapDay(nextRoadmapDay)}
                  className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                    isNextDayInFocus
                      ? "text-emerald-700 cursor-default"
                      : "text-blue-700 hover:underline cursor-pointer"
                  }`}
                >
                  {isNextDayInFocus ? "In Checklist" : "+ Pull Task"}
                </button>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Add Daily Focus Goal */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          <div className="sm:col-span-5">
            <label htmlFor="focus-task-input" className="sr-only">
              Daily focus task
            </label>
            <input
              id="focus-task-input"
              type="text"
              maxLength={140}
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Add a concrete daily goal (e.g., Solve 2 SQL join exercises)..."
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              aria-label="Goal category"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as FocusTask["category"])}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              <option value="Skill">Skill</option>
              <option value="Project">Project</option>
              <option value="Application">Application</option>
              <option value="Interview Prep">Interview Prep</option>
            </select>
          </div>

          <div className="sm:col-span-2 relative">
            <label htmlFor="focus-minutes-input" className="sr-only">
              Estimated minutes
            </label>
            <input
              id="focus-minutes-input"
              type="number"
              aria-label="Estimated minutes"
              min={5}
              max={240}
              value={newMinutes}
              onChange={(e) =>
                setNewMinutes(e.target.value === "" ? 0 : Number(e.target.value))
              }
              className="w-full rounded-lg border border-slate-300 pl-3 pr-10 py-2.5 text-sm text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400"
            >
              min
            </span>
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 shadow-xs transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add</span>
            </button>
          </div>
        </form>

        {formError && (
          <p role="alert" className="text-xs text-red-600">
            {formError}
          </p>
        )}

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="inline-flex gap-1 p-1 bg-slate-100 rounded-lg">
            {(["all", "pending", "completed"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3 py-1 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer ${
                  filter === tab
                    ? "bg-white text-navy-950 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-500 tabular-nums">
            Showing {filteredTasks.length} tasks
          </p>
        </div>

        {/* Checklist */}
        {filteredTasks.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-500">
            No tasks in this view. Add a goal above or switch filters.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {filteredTasks.map((task) => (
              <li
                key={task.id}
                className="py-3.5 flex items-center justify-between gap-4"
              >
                <button
                  type="button"
                  onClick={() => onToggleTask(task.id)}
                  className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer group"
                >
                  {task.completed ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" />
                  ) : (
                    <Circle className="w-5 h-5 text-slate-400 group-hover:text-blue-600 mt-0.5 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium ${
                        task.completed ? "line-through text-slate-400" : "text-slate-900"
                      }`}
                    >
                      {task.title}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                      {task.category} · {task.estimatedMinutes} min
                      {task.source === "roadmap" && task.roadmapDay
                        ? ` · Roadmap Day ${task.roadmapDay}`
                        : ""}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onRemoveTask(task.id)}
                  aria-label={`Delete ${task.title}`}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-700 hover:bg-red-50 transition-colors shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
