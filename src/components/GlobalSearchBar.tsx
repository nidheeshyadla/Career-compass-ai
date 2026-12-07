import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  BriefcaseBusiness,
  Building2,
  Compass,
  FileText,
  Search,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";
import { ENGINEERING_BRANCHES } from "../data/careerDomains";
import { ENGLISH_CHANNELS, ENGLISH_LESSON_TOPICS } from "../data/englishLearning";
import { OPPORTUNITIES, TRUSTED_OPPORTUNITY_PORTALS } from "../data/opportunities";
import { isPdfDocumentAccessible } from "../data/pdfLibrary";
import { BRANCH_VIDEO_CATEGORIES, TELUGU_CHANNELS } from "../data/teluguLearning";
import type {
  CoursePdfResource,
  GlobalSearchCategory,
  GlobalSearchResultItem,
  NavPage,
} from "../types";

export function buildGlobalSearchResults(
  rawQuery: string,
  coursePdfs: CoursePdfResource[]
): GlobalSearchResultItem[] {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return [];

  const results: GlobalSearchResultItem[] = [];
  const seenIds = new Set<string>();

  const pushUnique = (item: GlobalSearchResultItem) => {
    if (seenIds.has(item.id)) return;
    seenIds.add(item.id);
    results.push(item);
  };

  // 1. Jobs & Internships
  for (const opp of OPPORTUNITIES) {
    const haystack = [
      opp.title,
      opp.organization || "",
      opp.category,
      opp.opportunityCategory || "",
      opp.domain,
      opp.summary,
      ...(opp.requiredSkills || []),
    ]
      .join(" ")
      .toLowerCase();
    if (haystack.includes(query)) {
      pushUnique({
        id: `opp-${opp.id}`,
        category: "Jobs & Internships",
        title: opp.title,
        subtitle: `${opp.organization || "Sample Role Template"} · ${opp.category}`,
        badge: opp.sourceType === "demo" ? "Sample" : opp.category,
        targetPage: "opportunities",
        searchQuery: opp.title,
        opportunityCategory: opp.opportunityCategory,
      });
    }
  }

  // 2. Companies
  const companyMap = new Map<string, { name: string; category?: string }>();
  for (const opp of OPPORTUNITIES) {
    if (opp.organization) {
      companyMap.set(opp.organization.toLowerCase(), {
        name: opp.organization,
        category: opp.opportunityCategory,
      });
    }
  }
  for (const portal of TRUSTED_OPPORTUNITY_PORTALS) {
    companyMap.set(portal.organization.toLowerCase(), {
      name: portal.organization,
    });
  }
  for (const comp of companyMap.values()) {
    if (comp.name.toLowerCase().includes(query)) {
      pushUnique({
        id: `comp-${comp.name}`,
        category: "Companies",
        title: comp.name,
        subtitle: "Explore official listings & student programs",
        badge: "Organization",
        targetPage: "opportunities",
        searchQuery: comp.name,
      });
    }
  }

  // 3. Skills
  const skillSet = new Set<string>();
  OPPORTUNITIES.forEach((o) => o.requiredSkills?.forEach((s) => skillSet.add(s)));
  ENGINEERING_BRANCHES.forEach((b) => b.defaultSkills.forEach((s) => skillSet.add(s)));
  for (const skill of skillSet) {
    if (skill.toLowerCase().includes(query)) {
      pushUnique({
        id: `skill-${skill.toLowerCase()}`,
        category: "Skills",
        title: skill,
        subtitle: "Check Skill Gap Analyzer or Telugu/English practice lessons",
        badge: "Skill",
        targetPage: "skill-gap",
        searchQuery: skill,
      });
    }
  }

  // 4. Courses & Video Classes (Telugu + English)
  for (const cat of BRANCH_VIDEO_CATEGORIES) {
    for (const topic of cat.topics) {
      if (
        `${topic.topic} ${topic.summary} ${cat.title} ${topic.channelName || ""}`
          .toLowerCase()
          .includes(query)
      ) {
        pushUnique({
          id: `telugu-${topic.id}`,
          category: "Courses & Video Classes",
          title: topic.topic,
          subtitle: `Telugu Video Class · ${cat.codeLabel}`,
          badge: "Telugu Class",
          targetPage: "video-learning",
          videoTopic: topic.topic,
        });
      }
    }
  }
  for (const ch of TELUGU_CHANNELS) {
    if (`${ch.name} ${ch.focus}`.toLowerCase().includes(query)) {
      pushUnique({
        id: `tchannel-${ch.id}`,
        category: "Courses & Video Classes",
        title: ch.name,
        subtitle: ch.focus,
        badge: "Telugu Channel",
        targetPage: "video-learning",
      });
    }
  }
  for (const topic of ENGLISH_LESSON_TOPICS) {
    if (
      `${topic.title} ${topic.level} ${topic.skill} ${topic.channelName}`
        .toLowerCase()
        .includes(query)
    ) {
      pushUnique({
        id: `eng-${topic.id}`,
        category: "Courses & Video Classes",
        title: topic.title,
        subtitle: `English Class · ${topic.level} · ${topic.skill}`,
        badge: "English Class",
        targetPage: "english-learning",
      });
    }
  }
  for (const ch of ENGLISH_CHANNELS) {
    if (`${ch.name} ${ch.description}`.toLowerCase().includes(query)) {
      pushUnique({
        id: `echannel-${ch.id}`,
        category: "Courses & Video Classes",
        title: ch.name,
        subtitle: `${ch.levels.join(" / ")} · ${ch.skills.join(", ")}`,
        badge: "English Channel",
        targetPage: "english-learning",
      });
    }
  }

  // 5. Course PDFs (only published & accessible PDFs)
  for (const pdf of coursePdfs) {
    if (!isPdfDocumentAccessible(pdf)) continue;
    const haystack = [
      pdf.title,
      pdf.subject,
      pdf.branch,
      pdf.semester,
      pdf.regulation || "",
      pdf.moduleUnit,
      pdf.courseCategory,
      pdf.materialType,
      pdf.description,
    ]
      .join(" ")
      .toLowerCase();
    if (haystack.includes(query)) {
      pushUnique({
        id: `pdf-${pdf.id}`,
        category: "Course PDFs",
        title: pdf.title,
        subtitle: `${pdf.branch} · ${pdf.subject} · ${pdf.semester}`,
        badge: pdf.materialType,
        targetPage: "pdf-library",
        searchQuery: pdf.subject || pdf.title,
      });
    }
  }

  // 6. Learning Resources (Trusted Portals)
  for (const portal of TRUSTED_OPPORTUNITY_PORTALS) {
    if (`${portal.name} ${portal.organization} ${portal.description}`.toLowerCase().includes(query)) {
      pushUnique({
        id: `res-${portal.id}`,
        category: "Learning Resources",
        title: portal.name,
        subtitle: portal.scope,
        badge: "Trusted Portal",
        targetPage: "opportunities",
      });
    }
  }

  return results.slice(0, 24);
}

const CATEGORY_ICON: Record<GlobalSearchCategory, React.ComponentType<{ className?: string }>> = {
  "Jobs & Internships": BriefcaseBusiness,
  Companies: Building2,
  Skills: Wrench,
  "Courses & Video Classes": BookOpen,
  "Course PDFs": FileText,
  "Learning Resources": Compass,
};

interface GlobalSearchBarProps {
  coursePdfs: CoursePdfResource[];
  onSelectResult: (item: GlobalSearchResultItem) => void;
  onNavigate: (page: NavPage) => void;
}

export const GlobalSearchBar: React.FC<GlobalSearchBarProps> = ({
  coursePdfs,
  onSelectResult,
  onNavigate,
}) => {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(() => buildGlobalSearchResults(query, coursePdfs), [query, coursePdfs]);

  const grouped = useMemo(() => {
    const groups = new Map<GlobalSearchCategory, GlobalSearchResultItem[]>();
    for (const item of results) {
      const list = groups.get(item.category) ?? [];
      list.push(item);
      groups.set(item.category, list);
    }
    return Array.from(groups.entries());
  }, [results]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA" &&
        document.activeElement?.tagName !== "SELECT"
      ) {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const handlePick = (item: GlobalSearchResultItem) => {
    setOpen(false);
    setQuery("");
    onSelectResult(item);
  };

  return (
    <div ref={containerRef} className="relative flex-1 max-w-md min-w-0">
      <div className="relative flex items-center">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
        <input
          ref={inputRef}
          type="search"
          aria-label="Global search across jobs, internships, companies, skills, courses, and PDFs"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder="Search for jobs, internships, skills..."
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F8FF] dark:bg-slate-800 pl-9 pr-14 py-2 text-xs sm:text-sm text-[#101B3C] dark:text-slate-100 placeholder:text-[#64748B] dark:placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:border-[#155EEF] transition-colors"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="absolute right-2.5 p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        ) : (
          <span
            aria-hidden="true"
            className="hidden sm:inline-flex items-center justify-center absolute right-2.5 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-mono text-slate-400"
          >
            /
          </span>
        )}
      </div>

      {open && query.trim().length > 0 && (
        <div
          role="listbox"
          aria-label="Global search results"
          className="absolute left-0 right-0 mt-2 max-h-[70vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl z-50 divide-y divide-slate-100"
        >
          {grouped.length === 0 ? (
            <div className="p-6 text-center space-y-3">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-blue-600 mx-auto">
                <Search className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-navy-950">
                  No matches found for &ldquo;{query.trim()}&rdquo;
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Try searching for Python, React, SQL, Google, TCS, Data Analyst, or DBMS.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onNavigate("opportunities");
                  }}
                  className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100 cursor-pointer"
                >
                  Browse Opportunities
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onNavigate("pdf-library");
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  Open Course PDF Library
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onNavigate("ai-query-solver");
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Ask AI Query Solver</span>
                </button>
              </div>
            </div>
          ) : (
            grouped.map(([category, items]) => {
              const Icon = CATEGORY_ICON[category];
              return (
                <div key={category} className="py-2">
                  <div className="px-4 py-1.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <Icon className="w-3.5 h-3.5 text-blue-600" />
                    <span>{category}</span>
                    <span className="ml-auto text-slate-400">{items.length}</span>
                  </div>
                  <div>
                    {items.slice(0, 5).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        role="option"
                        onClick={() => handlePick(item)}
                        className="w-full px-4 py-2.5 text-left hover:bg-blue-50/70 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-semibold text-navy-950 truncate">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">
                            {item.subtitle}
                          </p>
                        </div>
                        {item.badge && (
                          <span className="shrink-0 rounded-md bg-blue-50 border border-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
