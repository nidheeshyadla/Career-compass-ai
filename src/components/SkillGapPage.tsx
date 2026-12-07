import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  CheckCircle2,
  Compass,
  ExternalLink,
  FolderGit2,
  ListChecks,
  Loader2,
  Plus,
  Sparkles,
  Target,
} from "lucide-react";
import { AiErrorFallbackCard } from "./AiErrorFallbackCard";
import { InlineSkillsEditor } from "./InlineSkillsEditor";
import { inferRelevantCategories } from "../data/careerDomains";
import {
  fetchClarifyingQuestions,
  isSafeHttpUrl,
  runSkillGapAnalysis,
} from "../services/api";
import {
  buildFallbackSkillGap,
  OFFICIAL_PORTAL_LINKS,
} from "../utils/careerFallbacks";
import type {
  CareerProfile,
  ClarifyingQuestion,
  NavPage,
  QuestionAnswer,
  SkillGapAnalysis,
} from "../types";

interface SkillGapPageProps {
  profile: CareerProfile;
  skillGap: SkillGapAnalysis | null;
  onSaveSkillGap: (analysis: SkillGapAnalysis) => void;
  onAddSkillToProfile: (skill: string) => void;
  onUpdateRoleAndSkills: (targetRole: string, skills: string[]) => void;
  onNavigate: (page: NavPage) => void;
  onOpenOpportunitiesCategory?: (category?: string) => void;
}

export const SkillGapPage: React.FC<SkillGapPageProps> = ({
  profile,
  skillGap,
  onSaveSkillGap,
  onAddSkillToProfile,
  onUpdateRoleAndSkills,
  onNavigate,
  onOpenOpportunitiesCategory,
}) => {
  const [targetRole, setTargetRole] = useState(
    skillGap?.targetRole || profile.targetRole
  );
  const [skillsDraft, setSkillsDraft] = useState<string[]>(profile.skills);
  const [stage, setStage] = useState<
    "idle" | "clarifying" | "loading-clarify" | "loading-analysis"
  >("idle");
  const [clarifyNote, setClarifyNote] = useState("");
  const [questions, setQuestions] = useState<ClarifyingQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [error, setError] = useState<unknown>(null);
  const [lastFailedStep, setLastFailedStep] = useState<"clarify" | "analysis" | null>(
    null
  );
  const inFlightRef = React.useRef(false);

  React.useEffect(() => {
    setSkillsDraft(profile.skills);
  }, [profile.skills]);

  React.useEffect(() => {
    setTargetRole(profile.targetRole);
  }, [profile.targetRole]);

  const executeSkillGapAnalysis = async (clarifications: QuestionAnswer[]) => {
    if (inFlightRef.current) return;
    const role = targetRole.trim();
    if (role.length < 2) {
      setError("Please specify a target career role (at least 2 characters).");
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
    setStage("loading-analysis");

    try {
      const result = await runSkillGapAnalysis({
        profile: updatedProfile,
        targetRole: role,
        clarifications,
      });
      onSaveSkillGap(result);
      setStage("idle");
    } catch (err) {
      setError(err);
      setLastFailedStep("analysis");
      const fallbackAnalysis = buildFallbackSkillGap(updatedProfile, role);
      onSaveSkillGap(fallbackAnalysis);
      setStage("idle");
    } finally {
      inFlightRef.current = false;
    }
  };

  const handleAnalyzeSkills = async (e: React.FormEvent) => {
    e.preventDefault();
    const clarifications: QuestionAnswer[] =
      questions.length > 0
        ? questions.map((q) => ({
            question: q.question,
            answer: (answers[q.id] || "").trim() || "Not specified",
          }))
        : [];
    await executeSkillGapAnalysis(clarifications);
  };

  const runClarifyStep = async () => {
    if (inFlightRef.current) return;
    const role = targetRole.trim();
    if (role.length < 2) {
      setError("Please specify a target career role (at least 2 characters).");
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
        mode: "skill-gap",
        profile: { ...profile, targetRole: role, skills: skillsDraft },
        targetRoleOverride: role,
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

  const handleRunReportWithClarifications = async () => {
    const clarifications: QuestionAnswer[] = questions.map((q) => ({
      question: q.question,
      answer: (answers[q.id] || "").trim() || "Not specified",
    }));
    await executeSkillGapAnalysis(clarifications);
  };

  const isSkillInProfile = (skillName: string) =>
    profile.skills.some((s) => s.toLowerCase() === skillName.toLowerCase());

  const matchedSkills = Array.isArray(skillGap?.matchedSkills) ? skillGap.matchedSkills : [];
  const missingSkills = Array.isArray(skillGap?.missingSkills) ? skillGap.missingSkills : [];
  const projectIdeas = Array.isArray(skillGap?.projectIdeas) ? skillGap.projectIdeas : [];
  const rawNextSteps = Array.isArray(skillGap?.nextSteps) ? skillGap.nextSteps : [];

  const recommendedSkills = useMemo(() => {
    if (Array.isArray(skillGap?.recommendedSkills) && skillGap.recommendedSkills.length > 0) {
      return skillGap.recommendedSkills;
    }
    return missingSkills.map((m) => m.skill);
  }, [skillGap, missingSkills]);

  const readinessSuggestions = useMemo(() => {
    if (
      Array.isArray(skillGap?.readinessSuggestions) &&
      skillGap.readinessSuggestions.length > 0
    ) {
      return skillGap.readinessSuggestions;
    }
    if (!skillGap) return [];
    return [
      `Connect your ${profile.degree} (${skillGap.branchUsed || profile.branch}) coursework with hands-on projects aligned to ${skillGap.targetRole}.`,
      `Build practical depth in ${missingSkills
        .slice(0, 2)
        .map((m) => m.skill)
        .join(" and ") || "core missing skills"} and document outcomes clearly on GitHub.`,
      "Review verified entry-level eligibility criteria on Official Opportunity Portals before applying.",
    ];
  }, [skillGap, profile.degree, profile.branch, missingSkills]);

  const relevantCategories = useMemo(() => {
    if (
      Array.isArray(skillGap?.relevantCategories) &&
      skillGap.relevantCategories.length > 0
    ) {
      return skillGap.relevantCategories;
    }
    if (!skillGap) return [];
    return inferRelevantCategories(
      skillGap.targetRole,
      skillGap.branchUsed || profile.branch,
      profile.interests
    );
  }, [skillGap, profile.branch, profile.interests]);

  const recommendedPortals = useMemo(() => {
    if (
      Array.isArray(skillGap?.recommendedPortals) &&
      skillGap.recommendedPortals.length > 0
    ) {
      return skillGap.recommendedPortals;
    }
    return OFFICIAL_PORTAL_LINKS;
  }, [skillGap]);

  const resolvedNextSteps =
    rawNextSteps.length > 0
      ? rawNextSteps
      : skillGap
      ? [
          `Start with ${missingSkills[0]?.skill ?? "the top priority skill"} for structured daily practice using the resources above.`,
          "Complete one small hands-on exercise or portfolio mini-project and publish it with a short summary.",
          "Convert these gaps into a 4-hours/day, 30-day schedule using the Personalized Career Roadmap.",
        ]
      : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100 mt-0.5">
            <Target className="w-5 h-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-navy-950">AI Skill Gap Analyzer</h1>
            <p className="text-sm text-slate-600 mt-1">
              Personalized to your{" "}
              <strong className="font-semibold text-blue-700">
                {profile.degree} · {profile.branch}
              </strong>{" "}
              profile. Compare current skills, spot priority gaps, and connect straight to matching
              internship &amp; job categories.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate("profile")}
          className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-600 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
        >
          Edit Branch &amp; Career Profile
        </button>
      </div>

      {/* Role Input & Baseline */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
        <div className="rounded-xl border border-blue-200/80 bg-blue-50/70 px-4 py-2.5 text-xs text-slate-700 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-semibold text-navy-950">Active Profile Context:</span>
          <span>{profile.educationLevel}</span>
          <span aria-hidden="true">·</span>
          <span>{profile.degree}</span>
          <span aria-hidden="true">·</span>
          <span className="font-semibold text-blue-800">{profile.branch}</span>
          {profile.interests.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>Interests: {profile.interests.join(", ")}</span>
            </>
          )}
        </div>

        <form onSubmit={handleAnalyzeSkills} className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
            <div className="lg:col-span-6">
              <label
                htmlFor="skill-gap-role"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Target Career Role
              </label>
              <input
                id="skill-gap-role"
                type="text"
                maxLength={120}
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g., Data Analyst or Junior Full-Stack Developer"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>
            <div className="lg:col-span-6 flex flex-wrap gap-2.5">
              <button
                type="submit"
                disabled={stage === "loading-clarify" || stage === "loading-analysis"}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 shadow-xs disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {stage === "loading-analysis" ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>
                  {stage === "loading-analysis" ? "Analyzing Skills..." : "Analyze Skills"}
                </span>
              </button>

              <button
                type="button"
                onClick={runClarifyStep}
                disabled={stage === "loading-clarify" || stage === "loading-analysis"}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs sm:text-sm font-semibold text-blue-700 hover:bg-blue-600 hover:text-white hover:border-blue-600 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {stage === "loading-clarify" ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Target className="w-4 h-4" />
                )}
                <span>Ask Clarifying Questions</span>
              </button>
            </div>
          </div>

          <InlineSkillsEditor
            idPrefix="skill-gap"
            label="Existing Skills"
            skills={skillsDraft}
            onChange={setSkillsDraft}
            helperText="Enter skills separated by commas (e.g., Python, SQL, Excel)"
          />
        </form>

        {(stage === "loading-clarify" || stage === "loading-analysis") && (
          <div className="flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-4 text-xs sm:text-sm text-blue-900">
            <Loader2 className="w-4 h-4 animate-spin text-blue-600 shrink-0" />
            <span>
              {stage === "loading-clarify"
                ? "Preparing tailored clarifying questions with Gemini AI..."
                : `Analyzing your skills against ${targetRole.trim()} expectations (${profile.branch}) with Gemini AI...`}
            </span>
          </div>
        )}

        {Boolean(error) && (
          <AiErrorFallbackCard
            error={error}
            loading={stage === "loading-clarify" || stage === "loading-analysis"}
            onRetry={
              lastFailedStep === "analysis"
                ? () =>
                    executeSkillGapAnalysis(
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

        {/* Optional Clarifying Questions Step */}
        {(stage === "clarifying" || stage === "loading-analysis") && questions.length > 0 && (
          <div className="pt-5 border-t border-slate-200 space-y-5">
            <div>
              <h2 className="text-base font-semibold text-navy-950">
                Optional Clarifying Questions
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
                onClick={handleRunReportWithClarifications}
                disabled={stage === "loading-analysis"}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 shadow-xs disabled:opacity-60 cursor-pointer"
              >
                {stage === "loading-analysis" ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Analyzing Skills...</span>
                  </>
                ) : (
                  <>
                    <Target className="w-4 h-4" />
                    <span>Analyze Skills with Answers</span>
                  </>
                )}
              </button>
              {stage !== "loading-analysis" && (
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

      {/* Skill Gap Results */}
      {skillGap && (
        <div className="space-y-6">
          {skillGap.isFallback && (
            <div
              role="status"
              className="rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 flex items-start gap-3"
            >
              <AlertTriangle className="w-4 h-4 text-amber-800 mt-0.5 shrink-0" />
              <div className="space-y-1">
                <p className="text-xs sm:text-sm font-semibold text-navy-950">
                  Basic Fallback Analysis (Not Gemini-Generated)
                </p>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {skillGap.fallbackNotice ||
                    "Showing basic role-based skill recommendations because Gemini AI was temporarily unavailable or rate-limited."}
                </p>
              </div>
            </div>
          )}

          {/* Colorful Skill Gap Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-500">Matched Skills</p>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100">
                  <CheckCircle2 className="w-4 h-4" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold text-emerald-700 tabular-nums">
                {matchedSkills.length}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-500">Essential Gaps</p>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600 border border-amber-100">
                  <AlertTriangle className="w-4 h-4" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold text-amber-700 tabular-nums">
                {missingSkills.filter((m) => m.priority.toLowerCase().includes("essential")).length}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-500">Recommended Total</p>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
                  <BookOpen className="w-4 h-4" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold text-blue-700 tabular-nums">
                {recommendedSkills.length}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-500">Portfolio Projects</p>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                  <FolderGit2 className="w-4 h-4" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold text-indigo-700 tabular-nums">
                {projectIdeas.length}
              </p>
            </div>
          </div>

          {/* 1. Current Skills Summary & 2. Matching Skills */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  {skillGap.isFallback ? "Basic Fallback Analysis" : "Gemini AI Guidance Report"}
                  <span aria-hidden="true"> · </span>
                  Domain: {skillGap.branchUsed || profile.branch}
                  <span aria-hidden="true"> · </span>
                  Role: {skillGap.targetRole}
                </p>
                <h2 className="text-xl font-bold text-navy-950 mt-0.5">
                  1. Current Skill Summary
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("roadmap")}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Build 30-Day Roadmap (4 hrs/day)</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2.5">
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                {skillGap.readinessSummary}
              </p>
              <p className="text-xs text-slate-500">
                <span className="font-semibold text-slate-700">Skills Evaluated: </span>
                {skillsDraft.length > 0 ? skillsDraft.join(" · ") : "Beginner baseline"}
              </p>
            </div>

            {/* 2. Matching Skills */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <h3 className="text-base font-bold text-navy-950">
                2. Matching Skills ({matchedSkills.length})
              </h3>
              {matchedSkills.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {matchedSkills.map((item) => (
                    <div
                      key={item.skill}
                      className="rounded-lg border border-emerald-200/80 bg-emerald-50/70 p-3.5"
                    >
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                        <p className="text-sm font-semibold text-slate-900">{item.skill}</p>
                      </div>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        {item.relevance}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs sm:text-sm text-slate-600">
                  No directly matched skills listed yet — add your existing skills above to see how
                  they map to {skillGap.targetRole}.
                </p>
              )}
            </div>
          </section>

          {/* 3. Missing Skills & 4. Recommended Skills to Learn */}
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <h2 className="text-lg font-bold text-navy-950">
                3. Missing Skills &amp; Priority Learning Plan ({missingSkills.length})
              </h2>
              <p className="text-xs text-slate-500">
                Includes why each skill matters, learning activities, and beginner resources
              </p>
            </div>

            {recommendedSkills.length > 0 && (
              <div className="rounded-2xl border border-blue-200/75 bg-blue-50/40 p-5 shadow-sm space-y-2">
                <h3 className="text-sm font-bold text-blue-800">
                  Recommended Skills to Learn Next
                </h3>
                <p className="text-xs sm:text-sm text-slate-700">
                  {recommendedSkills.join(" · ")}
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {missingSkills.map((item) => {
                const alreadyAdded = isSkillInProfile(item.skill);
                const activities =
                  Array.isArray(item.learningActivities) && item.learningActivities.length > 0
                    ? item.learningActivities
                    : [
                        `Read beginner documentation for ${item.skill} and recreate 2 guided examples.`,
                        `Apply ${item.skill} in a small practice exercise tailored to ${skillGap.targetRole}.`,
                      ];
                const resources = Array.isArray(item.resources) ? item.resources : [];

                return (
                  <article
                    key={item.skill}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3.5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs text-slate-500 tabular-nums">
                            <span
                              className={
                                item.priority.toLowerCase().includes("essential")
                                  ? "font-semibold text-amber-800"
                                  : "font-semibold text-blue-700"
                              }
                            >
                              {item.priority}
                            </span>
                            <span aria-hidden="true"> · </span>
                            <span>Est. ~{item.estimatedHours} hrs to learn basics</span>
                          </p>
                          <h3 className="text-lg font-semibold text-navy-950 mt-0.5">
                            {item.skill}
                          </h3>
                        </div>
                        <button
                          type="button"
                          disabled={alreadyAdded}
                          onClick={() => onAddSkillToProfile(item.skill)}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            alreadyAdded
                              ? "bg-emerald-50 text-emerald-800 border border-emerald-200 cursor-default"
                              : "border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white hover:border-blue-600"
                          }`}
                        >
                          {alreadyAdded ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>In Profile</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-3.5 h-3.5" />
                              <span>Mark Learned</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-slate-600 uppercase tracking-wide">
                          Why This Skill Is Important
                        </p>
                        <p className="text-sm text-slate-700 leading-relaxed">
                          {item.whyItMatters}
                        </p>
                      </div>

                      <div className="space-y-1.5 rounded-xl border border-slate-200/70 bg-slate-50/80 p-3.5">
                        <p className="text-xs font-semibold text-blue-700 flex items-center gap-1.5">
                          <ListChecks className="w-3.5 h-3.5 text-blue-600" />
                          <span>Suggested Learning Activities</span>
                        </p>
                        <ul className="space-y-1 text-xs text-slate-700 list-disc list-inside leading-relaxed">
                          {activities.map((act, aIdx) => (
                            <li key={aIdx}>{act}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 space-y-2">
                      <p className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                        <span>Beginner-Friendly Learning Resources</span>
                      </p>
                      <ul className="space-y-1.5">
                        {resources.map((res, rIdx) => {
                          const safe = isSafeHttpUrl(res.url);
                          return (
                            <li
                              key={rIdx}
                              className="flex items-center justify-between gap-2 text-xs text-slate-600"
                            >
                              <span className="truncate">
                                <span className="font-medium text-slate-900">{res.title}</span>
                                <span className="text-slate-400"> · </span>
                                <span>{res.provider}</span>
                                <span className="text-slate-400"> · </span>
                                <span>{res.format}</span>
                              </span>
                              {safe && (
                                <a
                                  href={res.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline whitespace-nowrap shrink-0"
                                >
                                  <span>Open</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* 4. Job-Readiness Improvement Suggestions, Next Steps & Mini-Projects */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
            {readinessSuggestions.length > 0 && (
              <div className="space-y-3">
                <h2 className="text-lg font-bold text-navy-950 flex items-center gap-2">
                  <Target className="w-4 h-4 text-blue-600" />
                  <span>4. Job-Readiness Improvement Suggestions</span>
                </h2>
                <ul className="space-y-2">
                  {readinessSuggestions.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 rounded-lg bg-blue-50/70 px-4 py-3 text-xs sm:text-sm text-slate-800 leading-relaxed"
                    >
                      <CheckCircle2 className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 space-y-3">
              <h3 className="text-base font-bold text-navy-950 flex items-center gap-2">
                <Compass className="w-4 h-4 text-blue-600" />
                <span>Beginner-Friendly Immediate Next Steps</span>
              </h3>
              <ol className="space-y-2">
                {resolvedNextSteps.map((step, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 rounded-lg bg-slate-50 px-4 py-3 text-xs sm:text-sm text-slate-700 leading-relaxed"
                  >
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white text-xs font-semibold shrink-0 tabular-nums mt-0.5">
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            {projectIdeas.length > 0 && (
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <h3 className="text-base font-bold text-navy-950">
                  Recommended Portfolio Mini-Projects
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {projectIdeas.map((proj, idx) => (
                    <div key={idx} className="rounded-lg bg-slate-50 p-4 space-y-2">
                      <h4 className="text-sm font-semibold text-navy-950">{proj.title}</h4>
                      <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                        {proj.description}
                      </p>
                      <p className="text-xs text-slate-500">
                        <span className="font-semibold text-slate-700">Skills Practiced: </span>
                        {(proj.skillsPracticed ?? []).join(" · ")}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* 5. Connected Relevant Internship & Job Categories + Official Portal Links */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-navy-950 flex items-center gap-2">
                  <BriefcaseBusiness className="w-4 h-4 text-blue-600" />
                  <span>5. Relevant Internship &amp; Job Categories + Official Portals</span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Explore categories aligned with {skillGap.targetRole} ({skillGap.branchUsed || profile.branch}) in Opportunity Finder or open official portals directly.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onOpenOpportunitiesCategory
                    ? onOpenOpportunitiesCategory(relevantCategories[0])
                    : onNavigate("opportunities")
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Open Opportunity Finder</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {relevantCategories.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-700">
                  Recommended Categories (click to filter Opportunity Finder):
                </p>
                <div className="flex flex-wrap gap-2">
                  {relevantCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() =>
                        onOpenOpportunitiesCategory
                          ? onOpenOpportunitiesCategory(cat)
                          : onNavigate("opportunities")
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-colors cursor-pointer"
                    >
                      <span>{cat}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              {recommendedPortals.map((portal) => {
                const safe = isSafeHttpUrl(portal.url);
                return (
                  <div
                    key={portal.url}
                    className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <h3 className="text-sm font-semibold text-navy-950">{portal.name}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {portal.description}
                      </p>
                    </div>
                    {safe ? (
                      <a
                        href={portal.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs transition-colors whitespace-nowrap"
                      >
                        <span>Visit Official Portal</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <span className="text-xs text-slate-500">
                        Visit official portal to search for opportunities
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
              {skillGap.disclaimer}
            </p>
          </section>
        </div>
      )}
    </div>
  );
};
