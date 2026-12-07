import React, { useState } from "react";
import {
  Activity,
  ArrowRight,
  Check,
  ClipboardCheck,
  FolderGit2,
  Loader2,
  LogOut,
  Map,
  MessagesSquare,
  ShieldCheck,
  Trash2,
  UserCheck,
} from "lucide-react";
import { computeLearningPerformanceSummary } from "../hooks/useCareerStore";
import type {
  AiConversation,
  CareerProfile,
  NavPage,
  SavedRoadmapRecord,
  StudentProject,
  TestAttemptRecord,
  WorkspaceActivity,
} from "../types";

interface MyProfileWorkspacePageProps {
  accountName: string;
  accountEmail: string;
  accountUid: string;
  profile: CareerProfile;
  conversations: AiConversation[];
  projects: StudentProject[];
  savedRoadmaps: SavedRoadmapRecord[];
  completedLessons: string[];
  completedDays: number[];
  testHistory: TestAttemptRecord[];
  activities: WorkspaceActivity[];
  onUpdateAccountName: (fullName: string) => Promise<void>;
  onUpdateProfile: (next: CareerProfile) => void;
  onActivateRoadmap: (roadmapId: string) => Promise<void>;
  onDeleteRoadmap: (roadmapId: string) => Promise<void>;
  onNavigate: (page: NavPage) => void;
  onLogout: () => Promise<void>;
}

export const MyProfileWorkspacePage: React.FC<MyProfileWorkspacePageProps> = ({
  accountName,
  accountEmail,
  accountUid,
  profile,
  conversations,
  projects,
  savedRoadmaps,
  completedLessons,
  completedDays,
  testHistory,
  activities,
  onUpdateAccountName,
  onUpdateProfile,
  onActivateRoadmap,
  onDeleteRoadmap,
  onNavigate,
  onLogout,
}) => {
  const [nameDraft, setNameDraft] = useState(accountName || profile.displayName);
  const [savingName, setSavingName] = useState(false);
  const [nameSaved, setNameSaved] = useState(false);

  const summary = computeLearningPerformanceSummary({
    completedLessons,
    testHistory,
    completedDays,
  });

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = nameDraft.trim();
    if (clean.length < 2) return;
    setSavingName(true);
    setNameSaved(false);
    try {
      await onUpdateAccountName(clean);
      onUpdateProfile({ ...profile, displayName: clean });
      setNameSaved(true);
    } finally {
      setSavingName(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 border border-blue-100 shadow-xs">
            <UserCheck className="w-5 h-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-navy-950">My Profile &amp; Personal Workspace</h1>
            <p className="text-sm text-slate-600 mt-1">
              Manage your student account, track saved roadmaps and learning progress, and review your
              recent activity.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate("profile")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 transition-colors cursor-pointer"
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Edit Career Profile</span>
          </button>
          <button
            type="button"
            onClick={() => void onLogout()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Account Identity + Quick Workspace Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-bold text-navy-950">Student Account Details</h2>
              <p className="text-xs text-slate-500">Isolated private profile · Firebase UID scoped</p>
            </div>
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
          </div>

          <form onSubmit={handleSaveName} className="space-y-3">
            <div>
              <label htmlFor="workspace-fullname" className="block text-xs font-semibold text-slate-700 mb-1">
                Full Name
              </label>
              <div className="flex gap-2">
                <input
                  id="workspace-fullname"
                  type="text"
                  maxLength={100}
                  value={nameDraft}
                  onChange={(e) => {
                    setNameDraft(e.target.value);
                    setNameSaved(false);
                  }}
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={savingName || nameDraft.trim().length < 2}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs disabled:opacity-60 cursor-pointer shrink-0"
                >
                  {savingName ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                  <span>Save Name</span>
                </button>
              </div>
              {nameSaved && (
                <p className="text-xs text-emerald-700 font-medium mt-1">
                  Account name updated.
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
              <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-3">
                <p className="text-slate-500">Email Address</p>
                <p className="font-semibold text-navy-950 truncate mt-0.5">{accountEmail}</p>
              </div>
              <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-3">
                <p className="text-slate-500">Education &amp; Branch</p>
                <p className="font-semibold text-navy-950 truncate mt-0.5">
                  {profile.degree} · {profile.educationLevel} · {profile.branch}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-3">
                <p className="text-slate-500">Specialisation</p>
                <p className="font-semibold text-navy-950 truncate mt-0.5">
                  {profile.specialization || "Not specified"}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-3">
                <p className="text-slate-500">Target Role</p>
                <p className="font-semibold text-navy-950 truncate mt-0.5">
                  {profile.targetRole}
                </p>
              </div>
            </div>
            <p className="text-[11px] text-slate-400 font-mono truncate">UID: {accountUid}</p>
          </form>
        </section>

        {/* My Learning Progress Summary */}
        <section className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-bold text-navy-950">My Learning Progress</h2>
              <p className="text-xs text-slate-500">Synced live across sessions</p>
            </div>
            <ClipboardCheck className="w-4 h-4 text-blue-600 shrink-0" />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-blue-100 bg-blue-50/55 p-3">
              <p className="text-[11px] font-medium text-blue-700">Lessons Watched</p>
              <p className="text-xl font-bold text-navy-950 tabular-nums mt-0.5">
                {summary.totalLessonsCompleted}
              </p>
            </div>
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/55 p-3">
              <p className="text-[11px] font-medium text-emerald-700">Roadmap Days</p>
              <p className="text-xl font-bold text-navy-950 tabular-nums mt-0.5">
                {completedDays.length}/30
              </p>
            </div>
            <div className="rounded-xl border border-indigo-100 bg-indigo-50/55 p-3">
              <p className="text-[11px] font-medium text-indigo-700">Practice Tests</p>
              <p className="text-xl font-bold text-navy-950 tabular-nums mt-0.5">
                {summary.practiceTestsAttempted}
              </p>
            </div>
            <div className="rounded-xl border border-amber-100 bg-amber-50/55 p-3">
              <p className="text-[11px] font-medium text-amber-700">Avg Test Score</p>
              <p className="text-xl font-bold text-navy-950 tabular-nums mt-0.5">
                {summary.averageTestScore}%
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate("conversations")}
              className="rounded-lg border border-slate-200 bg-white hover:bg-blue-50/50 hover:border-blue-200 p-3 flex items-center justify-between text-left cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <MessagesSquare className="w-4 h-4 text-blue-600" />
                <div>
                  <p className="text-xs font-semibold text-navy-950">My Conversations</p>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    {conversations.length} saved AI chats
                  </p>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate("projects")}
              className="rounded-lg border border-slate-200 bg-white hover:bg-blue-50/50 hover:border-blue-200 p-3 flex items-center justify-between text-left cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <FolderGit2 className="w-4 h-4 text-blue-600" />
                <div>
                  <p className="text-xs font-semibold text-navy-950">My Projects</p>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    {projects.length} portfolio projects
                  </p>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            </button>
          </div>
        </section>
      </div>

      {/* My Saved Roadmaps + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* My Saved Roadmaps */}
        <section className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-bold text-navy-950">My Saved Roadmaps</h2>
              <p className="text-xs text-slate-500">Restore or switch between saved 30-day plans</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("roadmap")}
              className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
            >
              Open Roadmap
            </button>
          </div>

          {savedRoadmaps.length === 0 ? (
            <div className="py-6 text-center space-y-2.5">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 border border-blue-100 mx-auto">
                <Map className="w-6 h-6" />
              </span>
              <p className="text-xs sm:text-sm text-slate-600">
                No saved roadmaps yet. Generate a 30-day Career Roadmap and it will appear here
                automatically.
              </p>
              <button
                type="button"
                onClick={() => onNavigate("roadmap")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs cursor-pointer"
              >
                Generate 30-Day Roadmap
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {savedRoadmaps.map((rm) => (
                <li key={rm.id} className="py-3.5 flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-semibold text-navy-950 truncate">
                      {rm.title}
                      {rm.isActive && (
                        <span className="ml-2 text-xs font-semibold text-emerald-700">
                          · Active
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {rm.targetRole} · {rm.branch} · {rm.completedDays.length}/30 days done
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {!rm.isActive ? (
                      <button
                        type="button"
                        onClick={() => {
                          void onActivateRoadmap(rm.id).then(() => onNavigate("roadmap"));
                        }}
                        className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs cursor-pointer"
                      >
                        Load
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onNavigate("roadmap")}
                        className="rounded-lg border border-blue-200 bg-blue-50/50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer"
                      >
                        View
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void onDeleteRoadmap(rm.id)}
                      aria-label={`Delete roadmap ${rm.title}`}
                      className="rounded-lg border border-slate-200 p-1.5 text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Recent Activity */}
        <section className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-bold text-navy-950">Recent Activity</h2>
              <p className="text-xs text-slate-500">Latest actions in your personal workspace</p>
            </div>
            <Activity className="w-4 h-4 text-blue-600 shrink-0" />
          </div>

          {activities.length === 0 ? (
            <p className="text-xs sm:text-sm text-slate-500 py-6 text-center">
              Your workspace actions—saved chats, projects, roadmaps, and practice tests—will
              appear here chronologically.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 max-h-[340px] overflow-y-auto pr-1">
              {activities.slice(0, 15).map((act) => (
                <li key={act.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                      {act.title}
                    </p>
                    {act.detail && (
                      <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{act.detail}</p>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-400 tabular-nums whitespace-nowrap shrink-0">
                    {new Date(act.createdAtMs).toLocaleDateString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
