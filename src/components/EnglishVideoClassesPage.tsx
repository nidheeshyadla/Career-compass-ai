import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Languages,
  Search,
  Youtube,
} from "lucide-react";
import {
  ENGLISH_CHANNELS,
  ENGLISH_LESSON_TOPICS,
  ENGLISH_LEVELS,
  ENGLISH_SKILL_CATEGORIES,
} from "../data/englishLearning";
import type { EnglishLevel, EnglishSkillCategory } from "../types";

interface EnglishVideoClassesPageProps {
  completedLessons: string[];
  onToggleLessonCompleted: (lessonId: string) => void;
}

export const EnglishVideoClassesPage: React.FC<EnglishVideoClassesPageProps> = ({
  completedLessons,
  onToggleLessonCompleted,
}) => {
  const [selectedLevel, setSelectedLevel] = useState<"All" | EnglishLevel>("All");
  const [selectedSkill, setSelectedSkill] = useState<"All" | EnglishSkillCategory>("All");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredChannels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ENGLISH_CHANNELS.filter((ch) => {
      const levelMatch = selectedLevel === "All" || ch.levels.includes(selectedLevel);
      const skillMatch = selectedSkill === "All" || ch.skills.includes(selectedSkill);
      const textMatch =
        !q ||
        ch.name.toLowerCase().includes(q) ||
        ch.description.toLowerCase().includes(q) ||
        ch.skills.some((s) => s.toLowerCase().includes(q));
      return levelMatch && skillMatch && textMatch;
    });
  }, [selectedLevel, selectedSkill, searchQuery]);

  const filteredLessons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ENGLISH_LESSON_TOPICS.filter((lesson) => {
      const levelMatch = selectedLevel === "All" || lesson.level === selectedLevel;
      const skillMatch = selectedSkill === "All" || lesson.skill === selectedSkill;
      const textMatch =
        !q ||
        lesson.title.toLowerCase().includes(q) ||
        lesson.summary.toLowerCase().includes(q) ||
        lesson.channelName.toLowerCase().includes(q) ||
        lesson.skill.toLowerCase().includes(q);
      return levelMatch && skillMatch && textMatch;
    });
  }, [selectedLevel, selectedSkill, searchQuery]);

  const englishWatchedCount = useMemo(
    () =>
      ENGLISH_LESSON_TOPICS.filter((lesson) => completedLessons.includes(lesson.id)).length,
    [completedLessons]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-100 shadow-xs">
            <Languages className="w-5 h-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-navy-950">English Video Classes</h1>
            <p className="text-sm text-slate-600 mt-1">
              Build workplace speaking, grammar, vocabulary, pronunciation, and listening fluency with
              trusted YouTube English educators.
            </p>
          </div>
        </div>
        <div className="rounded-xl border border-blue-100 bg-blue-50/70 px-3.5 py-2 text-xs text-slate-700 tabular-nums shrink-0">
          <strong className="text-blue-800">{englishWatchedCount}</strong> of{" "}
          {ENGLISH_LESSON_TOPICS.length} English lessons watched
        </div>
      </div>

      {/* Category & Skill Filters */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-navy-950">
            <Languages className="w-4 h-4 text-blue-600 shrink-0" />
            <h2 className="text-base font-semibold">Filter by Level &amp; Communication Skill</h2>
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search channels or topics..."
              aria-label="Search English video classes"
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-600 mr-1">Proficiency Level:</span>
            <button
              type="button"
              onClick={() => setSelectedLevel("All")}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                selectedLevel === "All"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-blue-50 hover:text-blue-700"
              }`}
            >
              All Levels
            </button>
            {ENGLISH_LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setSelectedLevel(lvl)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  selectedLevel === lvl
                    ? "bg-blue-600 text-white shadow-xs"
                    : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-600 mr-1">Skill Focus:</span>
            <button
              type="button"
              onClick={() => setSelectedSkill("All")}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                selectedSkill === "All"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-blue-50 hover:text-blue-700"
              }`}
            >
              All Skills
            </button>
            {ENGLISH_SKILL_CATEGORIES.map((skill) => (
              <button
                key={skill}
                type="button"
                onClick={() => setSelectedSkill(skill)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  selectedSkill === skill
                    ? "bg-blue-600 text-white shadow-xs"
                    : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                }`}
              >
                {skill}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Recommended YouTube Channels */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div>
          <h2 className="text-base font-semibold text-navy-950">
            Featured English YouTube Channels ({filteredChannels.length})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Official channels open directly on YouTube with full creator credit.
          </p>
        </div>

        {filteredChannels.length === 0 ? (
          <p className="text-xs sm:text-sm text-slate-500 py-4">
            No channels match your current filter. Reset filters to view all 6 English channels.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredChannels.map((channel, idx) => {
              const iconTones = [
                "bg-rose-50 text-rose-600 border-rose-100",
                "bg-blue-50 text-blue-600 border-blue-100",
                "bg-indigo-50 text-indigo-600 border-indigo-100",
                "bg-emerald-50 text-emerald-600 border-emerald-100",
                "bg-amber-50 text-amber-600 border-amber-100",
                "bg-sky-50 text-sky-600 border-sky-100",
              ];
              const tone = iconTones[idx % iconTones.length];
              return (
                <article
                  key={channel.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-blue-300 hover:shadow-md transition-all flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${tone}`}
                        >
                          <Youtube className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-navy-950 truncate">{channel.name}</h3>
                          <span className="text-[11px] font-medium text-slate-500">
                            {channel.handle}
                          </span>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">{channel.description}</p>

                    <p className="text-[11px] text-slate-600 pt-1">
                      <strong className="text-blue-800">Levels:</strong> {channel.levels.join(" · ")}
                      <br />
                      <strong className="text-blue-800">Focus:</strong> {channel.skills.join(" · ")}
                    </p>
                  </div>

                  <a
                    href={channel.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs transition-colors whitespace-nowrap"
                  >
                    <span>Open Channel</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Structured Practice Topics */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-navy-950">
            Practice Modules ({filteredLessons.length})
          </h2>
          {(selectedLevel !== "All" || selectedSkill !== "All" || searchQuery.trim()) && (
            <button
              type="button"
              onClick={() => {
                setSelectedLevel("All");
                setSelectedSkill("All");
                setSearchQuery("");
              }}
              className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>

        {filteredLessons.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm text-center text-sm text-slate-500">
            No English practice modules matched that combination. Try broadening the level or skill
            filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredLessons.map((lesson) => {
              const watched = completedLessons.includes(lesson.id);
              return (
                <article
                  key={lesson.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium text-blue-700">
                          {lesson.level} · {lesson.skill} · {lesson.channelName}
                        </p>
                        <h3 className="text-base font-bold text-navy-950 mt-0.5">{lesson.title}</h3>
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

                    <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-3 text-xs text-slate-700">
                      <span className="font-semibold text-navy-950">Practice Exercise: </span>
                      {lesson.practiceTip}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                    <a
                      href={lesson.youtubeSearchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs transition-colors"
                    >
                      <span>Find Lesson on YouTube</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <a
                      href={lesson.channelUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50/50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 transition-colors"
                    >
                      <span>Open Channel</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
