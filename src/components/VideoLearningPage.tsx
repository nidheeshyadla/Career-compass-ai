import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FolderPlus,
  Link2,
  Play,
  Plus,
  Search,
  Trash2,
  Video,
  Youtube,
} from "lucide-react";
import {
  BRANCH_VIDEO_CATEGORIES,
  getVideoCategoryForBranch,
  TELUGU_CHANNELS,
  toSafeYouTubeEmbedUrl,
} from "../data/teluguLearning";
import type {
  CareerProfile,
  CustomLearningCategory,
  VideoTopicLesson,
} from "../types";

interface VideoLearningPageProps {
  profile: CareerProfile;
  completedLessons: string[];
  customCategories: CustomLearningCategory[];
  customTopicLinks: Record<string, string>;
  initialTopicFilter?: string | null;
  onClearInitialTopicFilter?: () => void;
  onToggleLessonCompleted: (lessonId: string) => void;
  onSetCustomTopicLink: (topicId: string, url: string) => void;
  onAddCustomCategory: (title: string) => void;
  onAddCustomTopic: (categoryId: string, title: string, youtubeUrl?: string) => void;
  onRemoveCustomCategory: (categoryId: string) => void;
  onStartPracticeTest: (params: { topic: string; branch: string }) => void;
}

export const VideoLearningPage: React.FC<VideoLearningPageProps> = ({
  profile,
  completedLessons,
  customCategories,
  customTopicLinks,
  initialTopicFilter,
  onClearInitialTopicFilter,
  onToggleLessonCompleted,
  onSetCustomTopicLink,
  onAddCustomCategory,
  onAddCustomTopic,
  onRemoveCustomCategory,
  onStartPracticeTest,
}) => {
  const recommendedCategory = useMemo(
    () => getVideoCategoryForBranch(profile.branch),
    [profile.branch]
  );

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(recommendedCategory.id);
  const [searchQuery, setSearchQuery] = useState(initialTopicFilter ?? "");
  const [activePlayerLesson, setActivePlayerLesson] = useState<VideoTopicLesson | null>(null);
  const [editingLinkTopicId, setEditingLinkTopicId] = useState<string | null>(null);
  const [linkDraft, setLinkDraft] = useState("");
  const [linkError, setLinkError] = useState("");

  // Custom Category (Category J) state
  const [newCategoryTitle, setNewCategoryTitle] = useState("");
  const [topicInputs, setTopicInputs] = useState<Record<string, { title: string; url: string }>>(
    {}
  );

  React.useEffect(() => {
    if (initialTopicFilter) {
      setSearchQuery(initialTopicFilter);
    }
  }, [initialTopicFilter]);

  const activeCategory = useMemo(() => {
    if (selectedCategoryId === "all") return null;
    const found = BRANCH_VIDEO_CATEGORIES.find((c) => c.id === selectedCategoryId);
    if (found) return found;
    return recommendedCategory;
  }, [selectedCategoryId, recommendedCategory]);

  const displayedTopics = useMemo(() => {
    const baseList =
      selectedCategoryId === "all"
        ? BRANCH_VIDEO_CATEGORIES.flatMap((c) => c.topics)
        : selectedCategoryId === "custom"
        ? customCategories.flatMap((c) => c.topics)
        : activeCategory?.topics ?? [];

    const q = searchQuery.trim().toLowerCase();
    if (!q) return baseList;
    return baseList.filter(
      (t) =>
        t.topic.toLowerCase().includes(q) ||
        t.summary.toLowerCase().includes(q) ||
        t.importantConcepts.some((c) => c.toLowerCase().includes(q)) ||
        (t.channelName ?? "").toLowerCase().includes(q)
    );
  }, [selectedCategoryId, activeCategory, customCategories, searchQuery]);

  const getEffectiveUrls = (lesson: VideoTopicLesson) => {
    const customUrl = customTopicLinks[lesson.id];
    const directPlayable = customUrl || lesson.verifiedVideoUrl || lesson.verifiedPlaylistUrl;
    const embedUrl = toSafeYouTubeEmbedUrl(directPlayable);
    return {
      customUrl,
      directPlayable,
      embedUrl,
      primaryExternalUrl: directPlayable || lesson.youtubeSearchUrl || lesson.channelUrl,
    };
  };

  const handleSaveCustomLink = (topicId: string) => {
    const clean = linkDraft.trim();
    if (clean && !toSafeYouTubeEmbedUrl(clean)) {
      setLinkError(
        "Please paste a valid YouTube video or playlist URL (youtube.com/watch?v=..., youtu.be/..., or youtube.com/playlist?list=...)."
      );
      return;
    }
    setLinkError("");
    onSetCustomTopicLink(topicId, clean);
    setEditingLinkTopicId(null);
    setLinkDraft("");
  };

  const handleCreateCustomCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (newCategoryTitle.trim().length < 2) return;
    onAddCustomCategory(newCategoryTitle.trim());
    setNewCategoryTitle("");
    setSelectedCategoryId("custom");
  };

  const activePlayerUrls = activePlayerLesson ? getEffectiveUrls(activePlayerLesson) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 border border-blue-100 shadow-xs">
            <Video className="w-5 h-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-navy-950">Learn with Telugu Video Classes</h1>
            <p className="text-sm text-slate-600 mt-1">
              Curated Telugu engineering channels and branch-aligned video topics tailored to your{" "}
              <strong className="font-semibold text-blue-700">{profile.branch}</strong> profile.
            </p>
          </div>
        </div>
        <div className="rounded-xl border border-blue-100 bg-blue-50/70 px-3.5 py-2 text-xs text-slate-700 tabular-nums shrink-0">
          <strong className="text-blue-800">{completedLessons.length}</strong> lessons watched
          <span aria-hidden="true"> · </span>
          <span>Topic mastery requires passing a Practice Test (70%+)</span>
        </div>
      </div>

      {/* Embedded YouTube Player Panel */}
      {activePlayerLesson && activePlayerUrls && (
        <section
          aria-label="Embedded Telugu Video Player"
          className="rounded-xl border border-navy-200 bg-white overflow-hidden"
        >
          <div className="bg-navy-950 text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-slate-300">
                {activePlayerLesson.channelName || "YouTube Lesson"} · Attribution to original creator
              </p>
              <h2 className="text-sm sm:text-base font-semibold truncate">
                {activePlayerLesson.topic}
              </h2>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {activePlayerUrls.primaryExternalUrl && (
                <a
                  href={activePlayerUrls.primaryExternalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-medium text-white"
                >
                  <span>Open on YouTube</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              <button
                type="button"
                onClick={() => setActivePlayerLesson(null)}
                className="rounded-lg border border-white/25 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10 cursor-pointer"
              >
                Close Player
              </button>
            </div>
          </div>

          {activePlayerUrls.embedUrl ? (
            <div className="aspect-video w-full bg-slate-950">
              <iframe
                src={activePlayerUrls.embedUrl}
                title={`Telugu Video Lesson: ${activePlayerLesson.topic}`}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
          ) : (
            <div className="p-6 bg-slate-50 text-sm text-slate-700 space-y-2">
              <p>
                Inline embedding is only enabled for direct verified YouTube video or playlist links.
                You can open this topic directly on YouTube or attach a verified video link to watch inside CareerCompass AI.
              </p>
            </div>
          )}

          <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-600">
              Original video remains hosted on YouTube. Content credit:{" "}
              <strong className="text-slate-900">
                {activePlayerLesson.channelName || "Original YouTube Creator"}
              </strong>
              .
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleLessonCompleted(activePlayerLesson.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  completedLessons.includes(activePlayerLesson.id)
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                    : "border border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {completedLessons.includes(activePlayerLesson.id)
                    ? "Watched (Logged)"
                    : "Mark Lesson Watched"}
                </span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onStartPracticeTest({
                    topic: activePlayerLesson.topic,
                    branch: profile.branch,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs cursor-pointer"
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                <span>Take Topic Practice Test</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Recommended Telugu Channels */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-navy-950">
              Recommended Telugu Learning Channels
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Official YouTube channels with attribution. Lessons open on YouTube or play via safe YouTube embeds when verified.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
          {TELUGU_CHANNELS.map((ch) => (
            <div
              key={ch.id}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-navy-900">
                  <Youtube className="w-4 h-4 text-red-600 shrink-0" />
                  <h3 className="text-sm font-semibold text-navy-950 leading-snug">{ch.name}</h3>
                </div>
                <p className="text-xs font-medium text-slate-500">{ch.handle}</p>
                <p className="text-xs text-slate-600 leading-relaxed">{ch.focus}</p>
              </div>
              <a
                href={ch.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-colors whitespace-nowrap"
              >
                <span>Open Channel</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* Branch Category Filter Tabs + Search */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-navy-950">
              Engineering Branch Video Tracks (Categories A–J)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Matched to your branch:{" "}
              <strong className="text-blue-700">
                {recommendedCategory.codeLabel}. {recommendedCategory.title}
              </strong>
            </p>
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (!e.target.value && onClearInitialTopicFilter) {
                  onClearInitialTopicFilter();
                }
              }}
              placeholder="Filter topics or channels..."
              aria-label="Filter video topics"
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {BRANCH_VIDEO_CATEGORIES.map((cat) => {
            const active = selectedCategoryId === cat.id;
            const isBranchMatch = cat.id === recommendedCategory.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategoryId(cat.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-blue-600 text-white shadow-xs"
                    : isBranchMatch
                    ? "border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100"
                    : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {cat.codeLabel}. {cat.title}
                {isBranchMatch ? " (Your Branch)" : ""}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setSelectedCategoryId("custom")}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              selectedCategoryId === "custom"
                ? "bg-blue-600 text-white shadow-xs"
                : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
            }`}
          >
            J. Custom Categories ({customCategories.length})
          </button>
          <button
            type="button"
            onClick={() => setSelectedCategoryId("all")}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              selectedCategoryId === "all"
                ? "bg-blue-600 text-white shadow-xs"
                : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
            }`}
          >
            Browse All Topics
          </button>
        </div>

        {activeCategory && selectedCategoryId !== "all" && selectedCategoryId !== "custom" && (
          <p className="text-xs sm:text-sm text-slate-600 bg-slate-50 border border-slate-200/80 rounded-lg px-4 py-2.5">
            <strong className="text-navy-950">
              Category {activeCategory.codeLabel} — {activeCategory.title}:
            </strong>{" "}
            {activeCategory.description}
          </p>
        )}

        {/* Category J: Custom Learning Categories & Topics */}
        {selectedCategoryId === "custom" && (
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
            <form onSubmit={handleCreateCustomCategory} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={newCategoryTitle}
                onChange={(e) => setNewCategoryTitle(e.target.value)}
                placeholder="New custom category (e.g., Aerospace Propulsion or VLSI Verilog)"
                maxLength={80}
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-navy-700 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs cursor-pointer whitespace-nowrap shrink-0"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>Add Custom Category</span>
              </button>
            </form>

            {customCategories.length === 0 ? (
              <p className="text-xs text-slate-600">
                Create a custom learning category above for specialized domains or Other branches, then add topics and verified YouTube video links.
              </p>
            ) : (
              <div className="space-y-3">
                {customCategories.map((cat) => {
                  const draft = topicInputs[cat.id] ?? { title: "", url: "" };
                  return (
                    <div
                      key={cat.id}
                      className="rounded-lg border border-slate-200 bg-white p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-navy-950">
                          {cat.title} ({cat.topics.length} topics)
                        </h3>
                        <button
                          type="button"
                          onClick={() => onRemoveCustomCategory(cat.id)}
                          aria-label={`Remove category ${cat.title}`}
                          className="text-xs text-slate-500 hover:text-red-700 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                        <input
                          type="text"
                          value={draft.title}
                          onChange={(e) =>
                            setTopicInputs((prev) => ({
                              ...prev,
                              [cat.id]: { ...draft, title: e.target.value },
                            }))
                          }
                          placeholder="Topic name"
                          className="sm:col-span-5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                        />
                        <input
                          type="url"
                          value={draft.url}
                          onChange={(e) =>
                            setTopicInputs((prev) => ({
                              ...prev,
                              [cat.id]: { ...draft, url: e.target.value },
                            }))
                          }
                          placeholder="Optional verified YouTube video/playlist URL"
                          className="sm:col-span-5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!draft.title.trim()) return;
                            onAddCustomTopic(cat.id, draft.title, draft.url);
                            setTopicInputs((prev) => ({
                              ...prev,
                              [cat.id]: { title: "", url: "" },
                            }));
                          }}
                          className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Topic</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Topic Cards Grid */}
      {displayedTopics.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-2">
          <Video className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-navy-950">No topics matched your filter</p>
          <p className="text-xs text-slate-500">
            Clear the search filter or add a custom topic in Category J.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {displayedTopics.map((lesson) => {
            const watched = completedLessons.includes(lesson.id);
            const urls = getEffectiveUrls(lesson);
            const hasPlayableEmbed = Boolean(urls.embedUrl);
            const isVerified = lesson.hasVerifiedTeluguVideo || Boolean(urls.customUrl);
            const isEditing = editingLinkTopicId === lesson.id;

            return (
              <article
                key={lesson.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-slate-500">
                        {isVerified
                          ? lesson.channelName || "Verified Telugu Lesson"
                          : "Telugu Video Status"}
                      </p>
                      <h3 className="text-base font-bold text-navy-950 mt-0.5">{lesson.topic}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleLessonCompleted(lesson.id)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium shrink-0 cursor-pointer transition-colors ${
                        watched
                          ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                          : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{watched ? "Watched" : "Mark Watched"}</span>
                    </button>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {lesson.summary}
                  </p>

                  {!isVerified ? (
                    <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-900">
                      <span className="font-semibold">No recommended Telugu video added yet.</span>{" "}
                      {lesson.availabilityNote}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">{lesson.availabilityNote}</p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-xs">
                    <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-3 space-y-1">
                      <p className="font-semibold text-navy-950">Important Concepts</p>
                      <ul className="list-disc pl-4 text-slate-600 space-y-0.5">
                        {lesson.importantConcepts.slice(0, 3).map((c) => (
                          <li key={c}>{c}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-3 space-y-1">
                      <p className="font-semibold text-navy-950">Practical Exercise</p>
                      <p className="text-slate-600 leading-relaxed">{lesson.practicalExercise}</p>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {hasPlayableEmbed && (
                      <button
                        type="button"
                        onClick={() => setActivePlayerLesson(lesson)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Watch Embedded Lesson</span>
                      </button>
                    )}

                    {urls.primaryExternalUrl && (
                      <a
                        href={urls.primaryExternalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50"
                      >
                        <span>
                          {hasPlayableEmbed
                            ? "Open on YouTube"
                            : isVerified
                            ? `Search on ${lesson.channelName ?? "YouTube"}`
                            : "Search Telugu Lectures"}
                        </span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        onStartPracticeTest({ topic: lesson.topic, branch: profile.branch })
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-colors cursor-pointer"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      <span>Practice Test</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingLinkTopicId(isEditing ? null : lesson.id);
                        setLinkDraft(customTopicLinks[lesson.id] ?? "");
                        setLinkError("");
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-blue-700 ml-auto cursor-pointer"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      <span>{urls.customUrl ? "Edit Link" : "Attach Link"}</span>
                    </button>
                  </div>

                  {isEditing && (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
                      <label
                        htmlFor={`attach-link-${lesson.id}`}
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Attach Verified YouTube Video or Playlist URL (for embedded playback)
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          id={`attach-link-${lesson.id}`}
                          type="url"
                          value={linkDraft}
                          onChange={(e) => setLinkDraft(e.target.value)}
                          placeholder="https://www.youtube.com/watch?v=... or playlist?list=..."
                          className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveCustomLink(lesson.id)}
                          className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                        >
                          Save Link
                        </button>
                      </div>
                      {linkError && <p className="text-xs text-red-700">{linkError}</p>}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
