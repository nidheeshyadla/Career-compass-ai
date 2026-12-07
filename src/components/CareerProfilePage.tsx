import React, { useMemo, useState } from "react";
import { Check, Plus, RotateCcw, Save, UserCheck, X } from "lucide-react";
import {
  CURRENT_YEAR_OPTIONS,
  CUSTOM_BRANCH_OPTION,
  DEGREE_OPTIONS,
  ENGINEERING_BRANCHES,
  findBranchMetadata,
  isNamedBranch,
} from "../data/careerDomains";
import type { CareerProfile, NavPage, WorkType } from "../types";

interface CareerProfilePageProps {
  profile: CareerProfile;
  onSaveProfile: (next: CareerProfile) => void;
  onResetProfile: () => void;
  onNavigate: (page: NavPage) => void;
}

const SUGGESTED_SKILLS = [
  "HTML",
  "CSS",
  "JavaScript",
  "TypeScript",
  "React",
  "Node.js",
  "Python",
  "SQL",
  "Git",
  "REST APIs",
  "Java",
  "C/C++",
  "AutoCAD",
  "MATLAB",
  "Linux",
  "Docker",
  "Figma",
  "Pandas",
];

const INTEREST_OPTIONS = [
  "AI & Machine Learning",
  "Data Science & Analytics",
  "Frontend Engineering",
  "Full-Stack Web",
  "Backend & APIs",
  "Cyber Security",
  "Cloud & DevOps",
  "Embedded Systems & ECE",
  "IoT & Robotics",
  "Electrical & Power Systems",
  "Mechanical & CAD Design",
  "Civil & Structural Systems",
  "Product Management",
  "UI/UX Design",
];

const DEFAULT_ROLE_PRESETS = [
  "Junior Full-Stack Developer",
  "AI & Machine Learning Intern",
  "Data Analyst Intern",
  "Software Development Intern",
  "Web Development Intern",
  "Cyber Security Analyst Intern",
  "Embedded Systems & IoT Intern",
];

const WORK_TYPES: WorkType[] = ["Remote", "Hybrid", "On-site", "Open to All"];

export const CareerProfilePage: React.FC<CareerProfilePageProps> = ({
  profile,
  onSaveProfile,
  onResetProfile,
  onNavigate,
}) => {
  const [draft, setDraft] = useState<CareerProfile>(profile);
  const [branchSelection, setBranchSelection] = useState<string>(() =>
    isNamedBranch(profile.branch) ? profile.branch : CUSTOM_BRANCH_OPTION
  );
  const [customBranch, setCustomBranch] = useState<string>(() =>
    isNamedBranch(profile.branch) ? "" : profile.branch
  );
  const [degreeSelection, setDegreeSelection] = useState<string>(() =>
    DEGREE_OPTIONS.includes(profile.degree) ? profile.degree : "Other / Custom Degree"
  );
  const [customDegree, setCustomDegree] = useState<string>(() =>
    DEGREE_OPTIONS.includes(profile.degree) ? "" : profile.degree
  );
  const [skillInput, setSkillInput] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [savedBanner, setSavedBanner] = useState(false);

  // Keep draft and selectors synced when profile updates externally (e.g. reset)
  React.useEffect(() => {
    setDraft(profile);
    if (isNamedBranch(profile.branch)) {
      const matched = findBranchMetadata(profile.branch);
      setBranchSelection(matched ? matched.value : profile.branch);
      setCustomBranch("");
    } else {
      setBranchSelection(CUSTOM_BRANCH_OPTION);
      setCustomBranch(profile.branch);
    }
    if (DEGREE_OPTIONS.includes(profile.degree)) {
      setDegreeSelection(profile.degree);
      setCustomDegree("");
    } else {
      setDegreeSelection("Other / Custom Degree");
      setCustomDegree(profile.degree);
    }
  }, [profile]);

  const activeBranchValue =
    branchSelection === CUSTOM_BRANCH_OPTION ? customBranch : branchSelection;
  const activeDegreeValue =
    degreeSelection === "Other / Custom Degree" ? customDegree : degreeSelection;

  const branchMeta = useMemo(
    () => findBranchMetadata(activeBranchValue),
    [activeBranchValue]
  );

  const rolePresets = useMemo(() => {
    if (branchMeta && branchMeta.suggestedRoles.length > 0) {
      return Array.from(new Set([...branchMeta.suggestedRoles, ...DEFAULT_ROLE_PRESETS])).slice(
        0,
        7
      );
    }
    return DEFAULT_ROLE_PRESETS;
  }, [branchMeta]);

  const yearSelectOptions = useMemo(() => {
    if (CURRENT_YEAR_OPTIONS.includes(draft.educationLevel)) {
      return CURRENT_YEAR_OPTIONS;
    }
    return [draft.educationLevel, ...CURRENT_YEAR_OPTIONS];
  }, [draft.educationLevel]);

  const handleAddSkill = (rawSkill: string) => {
    const tokens = rawSkill
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (tokens.length === 0) return;

    const nextSkills = [...draft.skills];
    for (const clean of tokens) {
      if (clean.length > 40) {
        setErrors((prev) => ({
          ...prev,
          skills: "Each skill name must be 40 characters or less.",
        }));
        return;
      }
      if (!nextSkills.some((s) => s.toLowerCase() === clean.toLowerCase())) {
        nextSkills.push(clean);
      }
    }

    setDraft((prev) => ({ ...prev, skills: nextSkills }));
    setSkillInput("");
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy.skills;
      return copy;
    });
    setSavedBanner(false);
  };

  const handleRemoveSkill = (skill: string) => {
    setDraft((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skill),
    }));
    setSavedBanner(false);
  };

  const handleToggleInterest = (interest: string) => {
    setDraft((prev) => {
      const exists = prev.interests.includes(interest);
      return {
        ...prev,
        interests: exists
          ? prev.interests.filter((i) => i !== interest)
          : [...prev.interests, interest],
      };
    });
    setSavedBanner(false);
  };

  const validateAndSave = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    const resolvedBranch = activeBranchValue.trim();
    const resolvedDegree = activeDegreeValue.trim();

    if (!draft.displayName.trim()) {
      nextErrors.displayName = "Please enter a display name (first name or nickname is fine).";
    }
    if (!resolvedDegree) {
      nextErrors.degree = "Please select or enter your degree (e.g., B.Tech, B.Sc, BCA).";
    }
    if (!resolvedBranch) {
      nextErrors.branch = "Please select a branch or enter your custom engineering/career domain.";
    }
    if (!draft.targetRole.trim() || draft.targetRole.trim().length < 2) {
      nextErrors.targetRole = "Please enter a target career role (at least 2 characters).";
    }
    if (draft.skills.length === 0) {
      nextErrors.skills =
        "Add at least one current skill so AI analysis can benchmark your baseline.";
    }
    if (Number.isNaN(draft.weeklyHours) || draft.weeklyHours < 1 || draft.weeklyHours > 80) {
      nextErrors.weeklyHours = "Weekly study hours must be between 1 and 80.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onSaveProfile({
      ...draft,
      displayName: draft.displayName.trim(),
      degree: resolvedDegree,
      branch: resolvedBranch,
      specialization: (draft.specialization ?? "").trim() || "Artificial Intelligence and Machine Learning",
      targetRole: draft.targetRole.trim(),
      preferredLocation: draft.preferredLocation.trim() || "Flexible",
    });
    setSavedBanner(true);
  };

  const handleReset = () => {
    onResetProfile();
    setErrors({});
    setSavedBanner(false);
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 border border-blue-100 shadow-xs">
            <UserCheck className="w-5 h-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-navy-950">Career Profile</h1>
            <p className="text-sm text-slate-600 mt-1">
              Select your degree, engineering branch or career domain, current year, existing
              skills, interests, and target career role. Saved locally to personalize Opportunity
              Finder, Skill Gap Analyzer, and your 30-day roadmap.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50/60 px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Sample Profile</span>
        </button>
      </div>

      {savedBanner && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>
              Career profile saved. Opportunity Finder, Skill Gap Analyzer, and Career Roadmap
              are now personalized to {activeBranchValue}.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate("opportunities")}
              className="text-xs font-semibold text-emerald-900 underline underline-offset-4 whitespace-nowrap cursor-pointer"
            >
              View Opportunities
            </button>
            <button
              type="button"
              onClick={() => onNavigate("skill-gap")}
              className="text-xs font-semibold text-emerald-900 underline underline-offset-4 whitespace-nowrap cursor-pointer"
            >
              Go to Skill Gap Analyzer
            </button>
          </div>
        </div>
      )}

      <form
        onSubmit={validateAndSave}
        className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-8"
      >
        {/* Academic & Branch Details */}
        <div className="space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-navy-950">
              Education, Engineering Branch &amp; Domain
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Personalizes internship categories, official portals, skill-gap checks, and roadmap
              projects
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="profile-name"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Preferred Name
              </label>
              <input
                id="profile-name"
                type="text"
                maxLength={80}
                value={draft.displayName}
                onChange={(e) => {
                  setDraft({ ...draft, displayName: e.target.value });
                  setSavedBanner(false);
                }}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/15"
              />
              {errors.displayName && (
                <p className="mt-1 text-xs text-red-600">{errors.displayName}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="profile-level"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Current Year / Stage
              </label>
              <select
                id="profile-level"
                value={draft.educationLevel}
                onChange={(e) => {
                  setDraft({ ...draft, educationLevel: e.target.value });
                  setSavedBanner(false);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/15"
              >
                {yearSelectOptions.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="profile-degree-select"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Degree
              </label>
              <select
                id="profile-degree-select"
                value={degreeSelection}
                onChange={(e) => {
                  const val = e.target.value;
                  setDegreeSelection(val);
                  if (val !== "Other / Custom Degree") {
                    setDraft((prev) => ({ ...prev, degree: val }));
                  }
                  setSavedBanner(false);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/15"
              >
                {DEGREE_OPTIONS.map((deg) => (
                  <option key={deg} value={deg}>
                    {deg}
                  </option>
                ))}
              </select>
              {degreeSelection === "Other / Custom Degree" && (
                <input
                  id="profile-degree-custom"
                  type="text"
                  maxLength={80}
                  placeholder="Enter your degree (e.g., B.Des, B.Com, Integrated M.Sc)"
                  value={customDegree}
                  onChange={(e) => {
                    setCustomDegree(e.target.value);
                    setDraft((prev) => ({ ...prev, degree: e.target.value }));
                    setSavedBanner(false);
                  }}
                  className="mt-2 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/15"
                />
              )}
              {errors.degree && <p className="mt-1 text-xs text-red-600">{errors.degree}</p>}
            </div>

            <div>
              <label
                htmlFor="profile-branch-select"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Engineering Branch / Career Domain
              </label>
              <select
                id="profile-branch-select"
                value={branchSelection}
                onChange={(e) => {
                  const selected = e.target.value;
                  setBranchSelection(selected);
                  if (selected !== CUSTOM_BRANCH_OPTION) {
                    setDraft((prev) => ({ ...prev, branch: selected }));
                  } else {
                    setDraft((prev) => ({ ...prev, branch: customBranch }));
                  }
                  setSavedBanner(false);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/15"
              >
                {ENGINEERING_BRANCHES.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label}
                  </option>
                ))}
              </select>

              {branchSelection === CUSTOM_BRANCH_OPTION && (
                <div className="mt-2">
                  <label htmlFor="profile-custom-branch" className="sr-only">
                    Custom Engineering Branch or Career Domain
                  </label>
                  <input
                    id="profile-custom-branch"
                    type="text"
                    maxLength={100}
                    placeholder="Enter your custom branch or domain (e.g., Aerospace, Biotechnology)"
                    value={customBranch}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCustomBranch(val);
                      setDraft((prev) => ({ ...prev, branch: val }));
                      setSavedBanner(false);
                    }}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/15"
                  />
                </div>
              )}
              {errors.branch && <p className="mt-1 text-xs text-red-600">{errors.branch}</p>}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="profile-specialization"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Specialisation / Focus Track
              </label>
              <input
                id="profile-specialization"
                type="text"
                maxLength={120}
                placeholder="e.g., Artificial Intelligence and Machine Learning"
                value={draft.specialization ?? ""}
                onChange={(e) => {
                  setDraft({ ...draft, specialization: e.target.value });
                  setSavedBanner(false);
                }}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/15"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {[
                  "Artificial Intelligence and Machine Learning",
                  "Data Science & Analytics",
                  "Full-Stack Web Engineering",
                  "Cyber Security",
                  "Cloud Computing & DevOps",
                  "Embedded Systems & IoT",
                ].map((spec) => (
                  <button
                    key={spec}
                    type="button"
                    onClick={() => {
                      setDraft({ ...draft, specialization: spec });
                      setSavedBanner(false);
                    }}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      (draft.specialization ?? "") === spec
                        ? "bg-blue-600 text-white shadow-xs"
                        : "bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                    }`}
                  >
                    {spec}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-grad"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Graduation Year
              </label>
              <input
                id="profile-grad"
                type="text"
                maxLength={16}
                placeholder="e.g., 2027"
                value={draft.graduationYear}
                onChange={(e) => {
                  setDraft({ ...draft, graduationYear: e.target.value });
                  setSavedBanner(false);
                }}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 tabular-nums focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/15"
              />
            </div>

            <div>
              <label
                htmlFor="profile-hours"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Weekly Preparation Hours (28 hrs = 4 hrs/day)
              </label>
              <input
                id="profile-hours"
                type="number"
                min={1}
                max={80}
                value={draft.weeklyHours}
                onChange={(e) => {
                  setDraft({ ...draft, weeklyHours: Number(e.target.value) });
                  setSavedBanner(false);
                }}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 tabular-nums focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/15"
              />
              {errors.weeklyHours && (
                <p className="mt-1 text-xs text-red-600">{errors.weeklyHours}</p>
              )}
            </div>
          </div>
        </div>

        {/* Target Role & Work Preferences */}
        <div className="space-y-5 pt-2 border-t border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-navy-950">Target Role &amp; Work Preferences</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Choose a suggested target role for your branch or type your own career goal
            </p>
          </div>

          <div className="space-y-3">
            <label htmlFor="profile-role" className="block text-xs font-semibold text-slate-700">
              Target Career Role
            </label>
            <input
              id="profile-role"
              type="text"
              maxLength={120}
              value={draft.targetRole}
              onChange={(e) => {
                setDraft({ ...draft, targetRole: e.target.value });
                setSavedBanner(false);
              }}
              placeholder="e.g., Junior Full-Stack Developer"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/15"
            />
            {errors.targetRole && <p className="text-xs text-red-600">{errors.targetRole}</p>}
            <div className="flex flex-wrap gap-1.5">
              {rolePresets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setDraft({ ...draft, targetRole: preset });
                    setSavedBanner(false);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    draft.targetRole === preset
                      ? "bg-blue-600 text-white shadow-xs"
                      : "bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-2">
                Preferred Work Type
              </span>
              <div className="inline-flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg">
                {WORK_TYPES.map((wt) => (
                  <button
                    key={wt}
                    type="button"
                    onClick={() => {
                      setDraft({ ...draft, workType: wt });
                      setSavedBanner(false);
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      draft.workType === wt
                        ? "bg-white text-navy-950 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {wt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-location"
                className="block text-xs font-semibold text-slate-700 mb-2"
              >
                Preferred City / Region
              </label>
              <input
                id="profile-location"
                type="text"
                maxLength={100}
                placeholder="e.g., Remote, Bengaluru, Pune"
                value={draft.preferredLocation}
                onChange={(e) => {
                  setDraft({ ...draft, preferredLocation: e.target.value });
                  setSavedBanner(false);
                }}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>
          </div>
        </div>

        {/* Skills */}
        <div className="space-y-4 pt-2 border-t border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-navy-950">Existing Skills</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Add technical or domain skills you already know (comma-separated supported)
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <label htmlFor="profile-skill-input" className="sr-only">
              Add a skill
            </label>
            <input
              id="profile-skill-input"
              type="text"
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddSkill(skillInput);
                }
              }}
              placeholder="Type skills (e.g., TypeScript, SQL, AutoCAD) and press Add"
              className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
            <button
              type="button"
              onClick={() => handleAddSkill(skillInput)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Skill</span>
            </button>
          </div>

          {errors.skills && <p className="text-xs text-red-600">{errors.skills}</p>}

          <div className="flex flex-wrap gap-2">
            {draft.skills.map((skill) => (
              <button
                key={skill}
                type="button"
                onClick={() => handleRemoveSkill(skill)}
                title={`Remove ${skill}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800 hover:bg-red-50 hover:border-red-200 hover:text-red-800 transition-colors cursor-pointer"
              >
                <span>{skill}</span>
                <X className="w-3.5 h-3.5" />
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-500">Quick-add common skills:</p>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_SKILLS.filter(
                (s) => !draft.skills.some((existing) => existing.toLowerCase() === s.toLowerCase())
              ).map((skill) => (
                <button
                  key={skill}
                  type="button"
                  onClick={() => handleAddSkill(skill)}
                  className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-blue-400 hover:text-blue-700 transition-colors cursor-pointer"
                >
                  + {skill}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Interests */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-navy-950">Areas of Interest</h2>
            <p className="text-xs text-slate-500 mt-0.5">Select one or more career tracks you enjoy</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {INTEREST_OPTIONS.map((interest) => {
              const active = draft.interests.includes(interest);
              return (
                <button
                  key={interest}
                  type="button"
                  onClick={() => handleToggleInterest(interest)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-blue-600 text-white shadow-xs"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                  }`}
                >
                  {interest}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-100">
          {Object.keys(errors).length > 0 ? (
            <p role="alert" className="text-xs font-medium text-red-700">
              Please fix the highlighted fields above before saving.
            </p>
          ) : (
            <span />
          )}
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 shadow-xs transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Career Profile</span>
          </button>
        </div>
      </form>
    </div>
  );
};

