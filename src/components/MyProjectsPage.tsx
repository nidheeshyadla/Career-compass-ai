import React, { useMemo, useState } from "react";
import {
  Check,
  Edit3,
  ExternalLink,
  FolderGit2,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { isSafeHttpUrl } from "../services/api";
import type { CareerProfile, ProjectStatus, StudentProject } from "../types";

interface MyProjectsPageProps {
  profile: CareerProfile;
  projects: StudentProject[];
  onSaveProject: (input: {
    id?: string;
    title: string;
    description: string;
    techStack: string[];
    status: ProjectStatus;
    branch?: string;
    repoUrl?: string;
    demoUrl?: string;
  }) => Promise<StudentProject | null>;
  onDeleteProject: (projectId: string) => Promise<void>;
}

const PROJECT_STATUSES: ProjectStatus[] = ["Planned", "In Progress", "Completed"];

export const MyProjectsPage: React.FC<MyProjectsPageProps> = ({
  profile,
  projects,
  onSaveProject,
  onDeleteProject,
}) => {
  const [statusFilter, setStatusFilter] = useState<"All" | ProjectStatus>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [techStackInput, setTechStackInput] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("Planned");
  const [repoUrl, setRepoUrl] = useState("");
  const [demoUrl, setDemoUrl] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openCreateForm = () => {
    setEditingId(null);
    setTitle("");
    setDescription("");
    setTechStackInput(profile.skills.slice(0, 3).join(", "));
    setStatus("Planned");
    setRepoUrl("");
    setDemoUrl("");
    setFormError("");
    setFormOpen(true);
  };

  const openEditForm = (proj: StudentProject) => {
    setEditingId(proj.id);
    setTitle(proj.title);
    setDescription(proj.description);
    setTechStackInput(proj.techStack.join(", "));
    setStatus(proj.status);
    setRepoUrl(proj.repoUrl ?? "");
    setDemoUrl(proj.demoUrl ?? "");
    setFormError("");
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    const cleanTitle = title.trim();
    const cleanDesc = description.trim();
    const cleanRepo = repoUrl.trim();
    const cleanDemo = demoUrl.trim();

    if (cleanTitle.length < 2) {
      setFormError("Project title must be at least 2 characters.");
      return;
    }
    if (cleanRepo && !isSafeHttpUrl(cleanRepo)) {
      setFormError("Repository URL must start with https:// or http://.");
      return;
    }
    if (cleanDemo && !isSafeHttpUrl(cleanDemo)) {
      setFormError("Demo URL must start with https:// or http://.");
      return;
    }

    const techStack = techStackInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 25);

    setSaving(true);
    try {
      await onSaveProject({
        id: editingId ?? undefined,
        title: cleanTitle,
        description: cleanDesc,
        techStack,
        status,
        branch: profile.branch,
        repoUrl: cleanRepo || undefined,
        demoUrl: cleanDemo || undefined,
      });
      setFormOpen(false);
      setEditingId(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save project.");
    } finally {
      setSaving(false);
    }
  };

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((proj) => {
      const statusOk = statusFilter === "All" || proj.status === statusFilter;
      const textOk =
        !q ||
        proj.title.toLowerCase().includes(q) ||
        proj.description.toLowerCase().includes(q) ||
        proj.techStack.some((t) => t.toLowerCase().includes(q));
      return statusOk && textOk;
    });
  }, [projects, statusFilter, searchQuery]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 shadow-xs">
            <FolderGit2 className="w-5 h-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-navy-950">My Projects</h1>
            <p className="text-sm text-slate-600 mt-1">
              Plan, build, and showcase portfolio projects for {profile.targetRole} stored privately
              in your personal workspace.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Project</span>
        </button>
      </div>

      {/* Create / Edit Project Modal Card */}
      {formOpen && (
        <section className="rounded-2xl border border-blue-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-navy-950">
              {editingId ? "Edit Student Project" : "New Portfolio Project"}
            </h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label="Close project form"
              className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <p role="alert" className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {formError}
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="proj-title" className="block text-xs font-semibold text-slate-700 mb-1">
                  Project Title
                </label>
                <input
                  id="proj-title"
                  type="text"
                  required
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Campus Placement Tracker API"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="proj-status" className="block text-xs font-semibold text-slate-700 mb-1">
                  Status
                </label>
                <select
                  id="proj-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  {PROJECT_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="proj-desc" className="block text-xs font-semibold text-slate-700 mb-1">
                Description &amp; Measurable Outcome
              </label>
              <textarea
                id="proj-desc"
                rows={3}
                maxLength={2000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the problem solved, architecture, and what you learned..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="proj-tech" className="block text-xs font-semibold text-slate-700 mb-1">
                Tech Stack (comma-separated)
              </label>
              <input
                id="proj-tech"
                type="text"
                value={techStackInput}
                onChange={(e) => setTechStackInput(e.target.value)}
                placeholder="e.g., React, TypeScript, Node.js, PostgreSQL"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="proj-repo" className="block text-xs font-semibold text-slate-700 mb-1">
                  GitHub / Code Repository URL (optional)
                </label>
                <input
                  id="proj-repo"
                  type="url"
                  maxLength={300}
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  placeholder="https://github.com/username/project"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="proj-demo" className="block text-xs font-semibold text-slate-700 mb-1">
                  Live Demo / Documentation URL (optional)
                </label>
                <input
                  id="proj-demo"
                  type="url"
                  maxLength={300}
                  value={demoUrl}
                  onChange={(e) => setDemoUrl(e.target.value)}
                  placeholder="https://your-project-demo.example.com"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs disabled:opacity-60 cursor-pointer"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                <span>{editingId ? "Update Project" : "Save Project"}</span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Filter & Search Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(["All", ...PROJECT_STATUSES] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                statusFilter === st
                  ? "bg-blue-600 text-white shadow-xs"
                  : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-blue-50 hover:text-blue-700"
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search projects or tech stack..."
            aria-label="Search my projects"
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>

      {/* Projects List */}
      {filteredProjects.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 shadow-sm text-center space-y-3">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 mx-auto">
            <FolderGit2 className="w-6 h-6" />
          </span>
          <p className="text-base font-semibold text-navy-950">
            {projects.length === 0 ? "No portfolio projects saved yet" : "No projects match this filter"}
          </p>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
            Document your academic capstones, mini-projects, or hackathon builds to showcase them on
            your resume and internship applications.
          </p>
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add First Project</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredProjects.map((proj) => (
            <article
              key={proj.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border mt-0.5 ${
                        proj.status === "Completed"
                          ? "bg-emerald-50 text-emerald-600 border-emerald-100"
                          : proj.status === "In Progress"
                          ? "bg-blue-50 text-blue-600 border-blue-100"
                          : "bg-amber-50 text-amber-600 border-amber-100"
                      }`}
                    >
                      <FolderGit2 className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`text-xs font-semibold ${
                          proj.status === "Completed"
                            ? "text-emerald-700"
                            : proj.status === "In Progress"
                            ? "text-blue-700"
                            : "text-amber-700"
                        }`}
                      >
                        Status: {proj.status}
                      </p>
                      <h2 className="text-base font-bold text-navy-950 mt-0.5 truncate">
                        {proj.title}
                      </h2>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditForm(proj)}
                      aria-label={`Edit ${proj.title}`}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    {confirmDeleteId === proj.id ? (
                      <button
                        type="button"
                        onClick={() => {
                          void onDeleteProject(proj.id);
                          setConfirmDeleteId(null);
                        }}
                        className="rounded-lg bg-red-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
                      >
                        Confirm
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(proj.id)}
                        aria-label={`Delete ${proj.title}`}
                        className="rounded-lg border border-slate-200 p-1.5 text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {proj.description || "No description provided yet."}
                </p>

                {proj.techStack.length > 0 && (
                  <p className="text-xs text-slate-700">
                    <span className="font-semibold text-blue-800">Tech Stack: </span>
                    {proj.techStack.join(" · ")}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  {proj.repoUrl && isSafeHttpUrl(proj.repoUrl) && (
                    <a
                      href={proj.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50/50 px-2.5 py-1 font-semibold text-blue-700 hover:bg-blue-100 transition-colors"
                    >
                      <span>Repository</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {proj.demoUrl && isSafeHttpUrl(proj.demoUrl) && (
                    <a
                      href={proj.demoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-2.5 py-1 font-semibold text-white hover:bg-blue-700"
                    >
                      <span>Live Demo</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                <select
                  aria-label={`Change status for ${proj.title}`}
                  value={proj.status}
                  onChange={(e) =>
                    void onSaveProject({
                      id: proj.id,
                      title: proj.title,
                      description: proj.description,
                      techStack: proj.techStack,
                      status: e.target.value as ProjectStatus,
                      branch: proj.branch,
                      repoUrl: proj.repoUrl,
                      demoUrl: proj.demoUrl,
                    })
                  }
                  className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  {PROJECT_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
