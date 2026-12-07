import React, { useEffect, useMemo, useState } from "react";
import {
  Bookmark,
  BookmarkCheck,
  BriefcaseBusiness,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  GraduationCap,
  Info,
  Loader2,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { AiErrorFallbackCard } from "./AiErrorFallbackCard";
import { CompanyLogo } from "./CompanyLogo";
import { TrustedPortalsSection } from "./TrustedPortalsSection";
import { OPPORTUNITY_CATEGORIES_LIST } from "../data/careerDomains";
import { OPPORTUNITIES } from "../data/opportunities";
import { askCareerGuidance, isSafeHttpUrl } from "../services/api";
import type {
  ApplicationRecord,
  ApplicationStatus,
  CareerProfile,
  GuidanceResponse,
  Opportunity,
} from "../types";
import { analyzeOpportunityMatch } from "../utils/opportunityMatch";

interface OpportunityFinderPageProps {
  profile: CareerProfile;
  savedOpportunityIds: string[];
  applications: Record<string, ApplicationRecord>;
  pageMode?: "all" | "internships";
  initialCategoryFilter?: string | null;
  initialSearchQuery?: string | null;
  onClearInitialCategory?: () => void;
  onClearInitialSearch?: () => void;
  onToggleSave: (id: string) => void;
  onUpsertApplication: (
    opportunityId: string,
    patch: { status?: ApplicationStatus; notes?: string; appliedDate?: string }
  ) => void;
  onRemoveApplication: (opportunityId: string) => void;
}

const APPLICATION_STATUSES: ApplicationStatus[] = [
  "Preparing",
  "Applied",
  "Interviewing",
  "Offer / Accepted",
  "Archived",
];

type FinderTab = "discover" | "saved" | "tracker";
type SortMode = "best-match" | "official-first" | "saved-first";

export const OpportunityFinderPage: React.FC<OpportunityFinderPageProps> = ({
  profile,
  savedOpportunityIds,
  applications,
  pageMode = "all",
  initialCategoryFilter,
  initialSearchQuery,
  onClearInitialCategory,
  onClearInitialSearch,
  onToggleSave,
  onUpsertApplication,
  onRemoveApplication,
}) => {
  const [activeTab, setActiveTab] = useState<FinderTab>("discover");
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery || "");
  const [categoryFilter, setCategoryFilter] = useState<string>(
    pageMode === "internships" ? "Internship" : "All"
  );
  const [detailedCategoryFilter, setDetailedCategoryFilter] = useState<string>(
    initialCategoryFilter || "All"
  );
  const [domainFilter, setDomainFilter] = useState<string>("All");
  const [locationFilter, setLocationFilter] = useState<string>("All");
  const [workTypeFilter, setWorkTypeFilter] = useState<string>("All");
  const [sourceFilter, setSourceFilter] = useState<"all" | "external-portal" | "demo">("all");
  const [sortMode, setSortMode] = useState<SortMode>("best-match");
  const [matchProfileOnly, setMatchProfileOnly] = useState(false);
  const [trackerStatusFilter, setTrackerStatusFilter] = useState<"all" | ApplicationStatus>("all");

  const [selectedOpp, setSelectedOpp] = useState<Opportunity | null>(null);
  const [prepLoading, setPrepLoading] = useState(false);
  const [prepError, setPrepError] = useState<unknown>(null);
  const [prepGuidance, setPrepGuidance] = useState<GuidanceResponse | null>(null);
  const prepInFlightRef = React.useRef(false);

  useEffect(() => {
    setCategoryFilter(pageMode === "internships" ? "Internship" : "All");
    setActiveTab("discover");
  }, [pageMode]);

  useEffect(() => {
    if (initialCategoryFilter) {
      setDetailedCategoryFilter(initialCategoryFilter);
      setActiveTab("discover");
    }
  }, [initialCategoryFilter]);

  useEffect(() => {
    if (initialSearchQuery) {
      setSearchQuery(initialSearchQuery);
      setActiveTab("discover");
    }
  }, [initialSearchQuery]);

  useEffect(() => {
    if (!selectedOpp) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedOpp(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedOpp]);

  const domains = useMemo(
    () => ["All", ...Array.from(new Set(OPPORTUNITIES.map((o) => o.domain)))],
    []
  );

  const enrichedOpportunities = useMemo(() => {
    return OPPORTUNITIES.map((opp) => ({
      opp,
      match: analyzeOpportunityMatch(opp, profile),
      isSaved: savedOpportunityIds.includes(opp.id),
      application: applications[opp.id] ?? null,
    }));
  }, [profile, savedOpportunityIds, applications]);

  const filteredOpportunities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = enrichedOpportunities.filter(({ opp, match, isSaved }) => {
      if (activeTab === "saved" && !isSaved) return false;
      if (categoryFilter !== "All" && opp.category !== categoryFilter) return false;
      if (
        detailedCategoryFilter !== "All" &&
        opp.opportunityCategory !== detailedCategoryFilter
      ) {
        return false;
      }
      if (domainFilter !== "All" && opp.domain !== domainFilter) return false;
      if (workTypeFilter !== "All" && opp.workType !== workTypeFilter) return false;
      if (sourceFilter !== "all" && opp.sourceType !== sourceFilter) return false;
      if (matchProfileOnly && match.matchedSkills.length === 0) return false;

      if (locationFilter !== "All") {
        const locLower = (opp.location ?? "").toLowerCase();
        if (locationFilter === "Global" && !locLower.includes("global")) return false;
        if (locationFilter === "India" && !locLower.includes("india")) return false;
        if (
          locationFilter === "Illustrative" &&
          !locLower.includes("sample") &&
          !locLower.includes("illustrative")
        ) {
          return false;
        }
      }

      if (q) {
        const haystack = [
          opp.title,
          opp.organization ?? "",
          opp.domain,
          opp.opportunityCategory ?? "",
          opp.location ?? "",
          opp.eligibility ?? "",
          opp.summary,
          ...(opp.requiredSkills ?? []),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sortMode === "official-first") {
        if (a.opp.sourceType !== b.opp.sourceType) {
          return a.opp.sourceType === "external-portal" ? -1 : 1;
        }
      } else if (sortMode === "saved-first") {
        if (a.isSaved !== b.isSaved) return a.isSaved ? -1 : 1;
      }
      return b.match.sortScore - a.match.sortScore;
    });
  }, [
    enrichedOpportunities,
    activeTab,
    searchQuery,
    categoryFilter,
    detailedCategoryFilter,
    domainFilter,
    locationFilter,
    workTypeFilter,
    sourceFilter,
    matchProfileOnly,
    sortMode,
  ]);

  const trackedEntries = useMemo(() => {
    return enrichedOpportunities
      .filter((item) => item.application !== null)
      .filter(
        (item) =>
          trackerStatusFilter === "all" || item.application?.status === trackerStatusFilter
      )
      .sort((a, b) =>
        (b.application?.updatedAt ?? "").localeCompare(a.application?.updatedAt ?? "")
      );
  }, [enrichedOpportunities, trackerStatusFilter]);

  const trackerCounts = useMemo(() => {
    const all = Object.values(applications);
    return {
      total: all.length,
      preparing: all.filter((a) => a.status === "Preparing").length,
      applied: all.filter((a) => a.status === "Applied").length,
      interviewing: all.filter((a) => a.status === "Interviewing").length,
      offers: all.filter((a) => a.status === "Offer / Accepted").length,
    };
  }, [applications]);

  const handleOpenPrepModal = (opp: Opportunity) => {
    setSelectedOpp(opp);
    setPrepGuidance(null);
    setPrepError(null);
  };

  const handleRunAiPrepCheck = async (opp: Opportunity) => {
    if (prepInFlightRef.current) return;
    prepInFlightRef.current = true;
    setPrepLoading(true);
    setPrepError(null);
    try {
      const orgLabel = opp.organization ? ` (${opp.organization})` : "";
      const res = await askCareerGuidance({
        profile,
        opportunity: opp,
        question: `Evaluate how my current skills align with "${opp.title}"${orgLabel} and list practical preparation steps I can complete next.`,
      });
      setPrepGuidance(res);
    } catch (err) {
      setPrepError(err);
    } finally {
      setPrepLoading(false);
      prepInFlightRef.current = false;
    }
  };

  const resetFilters = () => {
    setSearchQuery("");
    setCategoryFilter("All");
    setDetailedCategoryFilter("All");
    setDomainFilter("All");
    setLocationFilter("All");
    setWorkTypeFilter("All");
    setSourceFilter("all");
    setMatchProfileOnly(false);
    onClearInitialCategory?.();
    onClearInitialSearch?.();
  };

  const isInternshipMode = pageMode === "internships";

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100 mt-0.5">
            {isInternshipMode ? (
              <GraduationCap className="w-5 h-5" />
            ) : (
              <BriefcaseBusiness className="w-5 h-5" />
            )}
          </span>
          <div>
            <h1 className="text-2xl font-bold text-navy-950">
              {isInternshipMode ? "Internships & Student Programs" : "Opportunity Finder"}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              {isInternshipMode
                ? "Focused internship discovery across AICTE, NCS, Google, Microsoft, TCS, and "
                : "Explore official career portals across all "}
              <strong className="font-semibold text-blue-700">
                {OPPORTUNITY_CATEGORIES_LIST.length} engineering &amp; graduate categories
              </strong>
              , personalized to your{" "}
              <strong className="font-semibold text-navy-950">{profile.branch}</strong> profile.
            </p>
          </div>
        </div>

        {/* Top Finder View Switcher */}
        <div className="inline-flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab("discover")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
              activeTab === "discover"
                ? "bg-white text-navy-950 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Discover ({OPPORTUNITIES.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("saved")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
              activeTab === "saved"
                ? "bg-white text-navy-950 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Saved ({savedOpportunityIds.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("tracker")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
              activeTab === "tracker"
                ? "bg-white text-navy-950 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Application Tracker ({trackerCounts.total})
          </button>
        </div>
      </div>

      {/* Transparency Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs sm:text-sm text-blue-950">
        <Info className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
        <p className="leading-relaxed">
          <span className="font-semibold">Honest Source Notice:</span> Official portal cards and
          category hubs link directly to verified public portals—always inspect the portal for
          live vacancies, verified employer names, eligibility, and closing dates. Items marked{" "}
          <span className="font-semibold text-amber-800">Demonstration Data</span> are sample role
          templates for skill benchmarking—no companies, openings, or deadlines are invented.
        </p>
      </div>

      {/* Official Opportunity Portals */}
      {activeTab === "discover" && (
        <TrustedPortalsSection
          variant="full"
          profile={profile}
          selectedCategory={detailedCategoryFilter}
          onSelectCategory={(cat) => {
            setDetailedCategoryFilter(cat);
            if (cat === "All") {
              onClearInitialCategory?.();
            }
          }}
        />
      )}

      {/* APPLICATION TRACKER VIEW */}
      {activeTab === "tracker" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-semibold text-slate-500">Preparing</p>
              <p className="mt-1.5 text-2xl font-bold text-blue-700 tabular-nums">
                {trackerCounts.preparing}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-semibold text-slate-500">Applied</p>
              <p className="mt-1.5 text-2xl font-bold text-indigo-700 tabular-nums">
                {trackerCounts.applied}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-semibold text-slate-500">Interviewing</p>
              <p className="mt-1.5 text-2xl font-bold text-amber-700 tabular-nums">
                {trackerCounts.interviewing}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-semibold text-slate-500">Offer / Accepted</p>
              <p className="mt-1.5 text-2xl font-bold text-emerald-700 tabular-nums">
                {trackerCounts.offers}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg">
              {(["all", ...APPLICATION_STATUSES] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setTrackerStatusFilter(status)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    trackerStatusFilter === status
                      ? "bg-white text-blue-700 font-semibold shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {status === "all" ? "All Tracked" : status}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-500 tabular-nums">
              Showing {trackedEntries.length} tracked entries
            </p>
          </div>

          {trackedEntries.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 shadow-sm text-center space-y-3">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 mx-auto">
                <ClipboardCheck className="w-6 h-6" />
              </span>
              <h2 className="text-base font-semibold text-navy-950">
                No tracked applications in this view
              </h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Click &ldquo;Track Application&rdquo; on any opportunity in Discover or Saved to
                monitor preparation status, application dates, and personal notes.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("discover")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs cursor-pointer"
              >
                Browse Opportunities
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {trackedEntries.map(({ opp, match, application }) => {
                if (!application) return null;
                const reqSkills = opp.requiredSkills ?? [];
                const primaryPortalUrl = isSafeHttpUrl(opp.externalUrl)
                  ? opp.externalUrl
                  : opp.portalLinks?.find((p) => isSafeHttpUrl(p.url))?.url;

                return (
                  <article
                    key={opp.id}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-100 pb-4">
                      <div className="flex items-start gap-3">
                        <CompanyLogo
                          organization={opp.organization}
                          isSample={opp.sourceType === "demo"}
                          size="md"
                        />
                        <div className="space-y-1">
                          <p className="text-xs text-slate-500">
                            {opp.organization ? `${opp.organization} · ` : ""}
                            {opp.workType ? `${opp.workType} · ` : ""}
                            <span
                              className={
                                opp.sourceType === "demo"
                                  ? "font-semibold text-amber-700"
                                  : "font-semibold text-emerald-700"
                              }
                            >
                              {opp.sourceLabel}
                            </span>
                          </p>
                          <h2 className="text-lg font-semibold text-navy-950">{opp.title}</h2>
                          <p className="text-xs text-blue-700 font-medium">
                            {match.matchTier}
                            {reqSkills.length > 0 && (
                              <>
                                {" "}
                                · {match.matchedSkills.length}/{reqSkills.length} profile skills matched
                              </>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {primaryPortalUrl ? (
                          <a
                            href={primaryPortalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-colors"
                          >
                            <span>Visit Official Portal</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        ) : (
                          <span className="text-xs font-medium text-slate-500 px-2">
                            Visit official portal to search for opportunities
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => onRemoveApplication(opp.id)}
                          aria-label={`Remove ${opp.title} from tracker`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-red-50 hover:border-red-200 hover:text-red-700 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                      <div className="md:col-span-3">
                        <label
                          htmlFor={`status-${opp.id}`}
                          className="block text-xs font-semibold text-slate-700 mb-1"
                        >
                          Application Status
                        </label>
                        <select
                          id={`status-${opp.id}`}
                          value={application.status}
                          onChange={(e) =>
                            onUpsertApplication(opp.id, {
                              status: e.target.value as ApplicationStatus,
                            })
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                        >
                          {APPLICATION_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="md:col-span-3">
                        <label
                          htmlFor={`date-${opp.id}`}
                          className="block text-xs font-semibold text-slate-700 mb-1"
                        >
                          Applied / Target Date
                        </label>
                        <input
                          id={`date-${opp.id}`}
                          type="date"
                          value={application.appliedDate ?? ""}
                          onChange={(e) =>
                            onUpsertApplication(opp.id, { appliedDate: e.target.value })
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none"
                        />
                      </div>

                      <div className="md:col-span-6">
                        <label
                          htmlFor={`notes-${opp.id}`}
                          className="block text-xs font-semibold text-slate-700 mb-1"
                        >
                          Preparation &amp; Application Notes
                        </label>
                        <input
                          id={`notes-${opp.id}`}
                          type="text"
                          maxLength={300}
                          value={application.notes}
                          onChange={(e) =>
                            onUpsertApplication(opp.id, { notes: e.target.value })
                          }
                          placeholder="e.g., Tailored GitHub README, need 1 SQL project before applying..."
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                        />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* DISCOVER & SAVED VIEWS */}
      {activeTab !== "tracker" && (
        <>
          {/* Search & Filters */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
              <div className="sm:col-span-2 lg:col-span-4 relative">
                <label htmlFor="opp-search-input" className="sr-only">
                  Search opportunities
                </label>
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="opp-search-input"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search role, category, skill, or domain..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                />
              </div>

              <div className="lg:col-span-3">
                <select
                  aria-label="Filter by opportunity category"
                  value={detailedCategoryFilter}
                  onChange={(e) => {
                    setDetailedCategoryFilter(e.target.value);
                    if (e.target.value === "All") {
                      onClearInitialCategory?.();
                    }
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-800 focus:bg-white focus:border-blue-600 focus:outline-none"
                >
                  <option value="All">All 18 Opportunity Categories</option>
                  {OPPORTUNITY_CATEGORIES_LIST.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-2">
                <select
                  aria-label="Filter by domain"
                  value={domainFilter}
                  onChange={(e) => setDomainFilter(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-800 focus:bg-white focus:border-blue-600 focus:outline-none"
                >
                  {domains.map((d) => (
                    <option key={d} value={d}>
                      {d === "All" ? "All Domains" : d}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-1">
                <select
                  aria-label="Filter by work type"
                  value={workTypeFilter}
                  onChange={(e) => setWorkTypeFilter(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-2 text-sm text-slate-800 focus:bg-white focus:border-blue-600 focus:outline-none"
                >
                  <option value="All">Mode</option>
                  <option value="Remote">Remote</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="On-site">On-site</option>
                </select>
              </div>

              <div className="lg:col-span-2">
                <select
                  aria-label="Filter by location or source"
                  value={locationFilter !== "All" ? `loc:${locationFilter}` : `src:${sourceFilter}`}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val.startsWith("loc:")) {
                      setLocationFilter(val.slice(4));
                      setSourceFilter("all");
                    } else {
                      setLocationFilter("All");
                      setSourceFilter(val.slice(4) as "all" | "external-portal" | "demo");
                    }
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-800 focus:bg-white focus:border-blue-600 focus:outline-none"
                >
                  <option value="src:all">All Locations &amp; Sources</option>
                  <option value="loc:India">India</option>
                  <option value="loc:Global">Global / Remote</option>
                  <option value="src:external-portal">Official Portals Only</option>
                  <option value="src:demo">Sample Role Templates</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="inline-flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg">
                {["All", "Internship", "Fresher Job", "Learning Program"].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      categoryFilter === cat
                        ? "bg-white text-blue-700 font-semibold shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  aria-label="Sort opportunities"
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as SortMode)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none cursor-pointer"
                >
                  <option value="best-match">Sort: Best Profile Match</option>
                  <option value="official-first">Sort: Official Portals First</option>
                  <option value="saved-first">Sort: Saved First</option>
                </select>
                <button
                  type="button"
                  onClick={() => setMatchProfileOnly((prev) => !prev)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    matchProfileOnly
                      ? "border-blue-600 bg-blue-600 text-white shadow-xs"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                  }`}
                >
                  {matchProfileOnly ? "Matched to My Skills: On" : "Filter by My Skills"}
                </button>
                {(searchQuery ||
                  categoryFilter !== "All" ||
                  detailedCategoryFilter !== "All" ||
                  domainFilter !== "All" ||
                  locationFilter !== "All" ||
                  workTypeFilter !== "All" ||
                  sourceFilter !== "all" ||
                  matchProfileOnly) && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-xs font-semibold text-blue-700 hover:underline underline-offset-4 cursor-pointer"
                  >
                    Reset filters
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>
              Matched against your profile:{" "}
              <strong className="text-slate-800">{profile.branch}</strong> ·{" "}
              <strong className="text-slate-800">{profile.targetRole}</strong> ({profile.workType})
              {detailedCategoryFilter !== "All" && (
                <>
                  {" "}
                  · Category: <strong className="text-blue-700">{detailedCategoryFilter}</strong>
                </>
              )}
            </span>
            <span className="tabular-nums">
              Showing {filteredOpportunities.length} opportunities
            </span>
          </div>

          {/* Results List */}
          {filteredOpportunities.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 shadow-sm text-center space-y-3">
              <p className="text-base font-semibold text-slate-900">
                {activeTab === "saved"
                  ? "No saved opportunities match your filters"
                  : "No listings match your current filters"}
              </p>
              <p className="text-sm text-slate-600">
                {activeTab === "saved"
                  ? "Bookmark opportunities from Discover to review and track them here."
                  : "Try clearing one or more filters or switching off the skill-match toggle."}
              </p>
              <button
                type="button"
                onClick={() => {
                  resetFilters();
                  if (activeTab === "saved") setActiveTab("discover");
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs cursor-pointer"
              >
                {activeTab === "saved" ? "Browse Discover" : "Show All Opportunities"}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {filteredOpportunities.map(({ opp, match, isSaved, application }) => {
                const reqSkills = opp.requiredSkills ?? [];
                const hasDirectExternalUrl =
                  opp.sourceType === "external-portal" && isSafeHttpUrl(opp.externalUrl);
                const fallbackPortalUrl = opp.portalLinks?.find((p) =>
                  isSafeHttpUrl(p.url)
                )?.url;
                const actionPortalUrl = hasDirectExternalUrl ? opp.externalUrl : fallbackPortalUrl;

                return (
                  <article
                    key={opp.id}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between gap-5"
                  >
                    <div className="space-y-3.5">
                      {/* Unboxed Metadata Line */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="text-xs text-slate-500 leading-relaxed">
                          <span className="font-semibold text-blue-700">
                            {opp.opportunityCategory || opp.category}
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span>{opp.domain}</span>
                          {opp.workType && (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span>{opp.workType}</span>
                            </>
                          )}
                          <span aria-hidden="true"> · </span>
                          <span
                            className={
                              opp.sourceType === "demo"
                                ? "font-semibold text-amber-700"
                                : "font-semibold text-emerald-700"
                            }
                          >
                            {opp.sourceLabel}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => onToggleSave(opp.id)}
                          aria-label={isSaved ? "Remove bookmark" : "Bookmark opportunity"}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors shrink-0 cursor-pointer ${
                            isSaved
                              ? "border-blue-600 bg-blue-600 text-white shadow-xs"
                              : "border-slate-200 bg-white text-slate-600 hover:text-blue-700 hover:border-blue-300"
                          }`}
                        >
                          {isSaved ? (
                            <>
                              <BookmarkCheck className="w-3.5 h-3.5" />
                              <span>Saved</span>
                            </>
                          ) : (
                            <>
                              <Bookmark className="w-3.5 h-3.5" />
                              <span>Save</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="flex items-start gap-3.5">
                        <CompanyLogo
                          organization={opp.organization}
                          isSample={opp.sourceType === "demo"}
                          size="lg"
                        />
                        <div>
                          <h2 className="text-lg font-semibold text-navy-950 leading-snug">
                            {opp.title}
                          </h2>
                          {(opp.organization || opp.location) && (
                            <p className="text-sm font-medium text-slate-700 mt-0.5">
                              {[opp.organization, opp.location].filter(Boolean).join(" · ")}
                            </p>
                          )}
                        </div>
                      </div>

                      <p className="text-sm text-slate-600 leading-relaxed">{opp.summary}</p>

                      {/* Profile Match Explanation */}
                      <div className="pt-3 border-t border-slate-100 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-xs font-semibold text-navy-950">
                            Why This Matches Your Profile
                          </h3>
                          <span
                            className={`text-xs font-semibold ${
                              match.matchTier === "Strong Profile Match"
                                ? "text-emerald-700"
                                : match.matchTier === "Good Profile Match"
                                ? "text-blue-700"
                                : "text-slate-600"
                            }`}
                          >
                            {match.matchTier}
                          </span>
                        </div>
                        <ul className="space-y-1">
                          {match.reasons.slice(0, 3).map((reason, idx) => (
                            <li
                              key={idx}
                              className="text-xs text-slate-700 leading-relaxed flex items-start gap-1.5"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 mt-0.5 shrink-0" />
                              <span>{reason}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <dl className="grid grid-cols-1 gap-1.5 pt-3 border-t border-slate-100 text-xs">
                        {opp.eligibility && (
                          <div>
                            <dt className="font-semibold text-slate-700 inline">Eligibility: </dt>
                            <dd className="text-slate-600 inline">{opp.eligibility}</dd>
                          </div>
                        )}
                        {reqSkills.length > 0 && (
                          <div>
                            <dt className="font-semibold text-slate-700 inline">
                              Required Skills ({match.matchedSkills.length}/{reqSkills.length}{" "}
                              matched):{" "}
                            </dt>
                            <dd className="text-slate-600 inline">{reqSkills.join(" · ")}</dd>
                          </div>
                        )}
                        {opp.deadline && (
                          <div>
                            <dt className="font-semibold text-slate-700 inline">Deadline: </dt>
                            <dd className="text-slate-600 inline">{opp.deadline}</dd>
                          </div>
                        )}
                        {!hasDirectExternalUrl && (
                          <div>
                            <dt className="font-semibold text-slate-700 inline">
                              Application Link:{" "}
                            </dt>
                            <dd className="text-slate-600 inline">
                              Visit official portal to search for opportunities
                            </dd>
                          </div>
                        )}
                      </dl>

                      {opp.portalLinks && opp.portalLinks.length > 0 && (
                        <div className="pt-3 border-t border-slate-100 space-y-2">
                          <p
                            className={`text-xs font-semibold ${
                              opp.sourceType === "demo" ? "text-amber-900" : "text-blue-800"
                            }`}
                          >
                            {opp.sampleNotice ||
                              "Search verified live listings on Official Opportunity Portals:"}
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {opp.portalLinks
                              .filter((pl) => isSafeHttpUrl(pl.url))
                              .map((pl) => (
                                <a
                                  key={pl.url}
                                  href={pl.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-colors"
                                >
                                  <span>{pl.label}</span>
                                  <ExternalLink className="w-3 h-3 shrink-0" />
                                </a>
                              ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Footer Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-2.5 pt-4 border-t border-slate-100">
                      <div className="flex flex-wrap items-center gap-2">
                        {application ? (
                          <div className="inline-flex items-center gap-2">
                            <select
                              aria-label={`Application status for ${opp.title}`}
                              value={application.status}
                              onChange={(e) =>
                                onUpsertApplication(opp.id, {
                                  status: e.target.value as ApplicationStatus,
                                })
                              }
                              className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-900 focus:outline-none cursor-pointer"
                            >
                              {APPLICATION_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  Status: {st}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => setActiveTab("tracker")}
                              className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Notes
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              onUpsertApplication(opp.id, { status: "Preparing" })
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <ClipboardCheck className="w-3.5 h-3.5" />
                            <span>Track Application</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleOpenPrepModal(opp)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>AI Prep</span>
                        </button>
                      </div>

                      {actionPortalUrl ? (
                        <a
                          href={actionPortalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs transition-colors whitespace-nowrap shrink-0"
                        >
                          <span>Visit Official Portal</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        <span className="text-xs font-medium text-amber-800">
                          Visit official portal to search for opportunities
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Opportunity Details & AI Prep Modal */}
      {selectedOpp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="opp-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedOpp(null);
            }
          }}
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="flex items-start gap-3.5">
                <CompanyLogo
                  organization={selectedOpp.organization}
                  isSample={selectedOpp.sourceType === "demo"}
                  size="lg"
                />
                <div>
                  <p className="text-xs font-semibold text-slate-500">
                    {selectedOpp.organization ? `${selectedOpp.organization} · ` : ""}
                    <span
                      className={
                        selectedOpp.sourceType === "demo" ? "text-amber-700" : "text-emerald-700"
                      }
                    >
                      {selectedOpp.sourceLabel}
                    </span>
                  </p>
                  <h2 id="opp-modal-title" className="text-xl font-bold text-navy-950 mt-1">
                    {selectedOpp.title}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOpp(null)}
                aria-label="Close details"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-slate-700">
              <p>{selectedOpp.summary}</p>
              {selectedOpp.eligibility && (
                <p>
                  <span className="font-semibold text-slate-900">Eligibility: </span>
                  {selectedOpp.eligibility}
                </p>
              )}
              {selectedOpp.requiredSkills && selectedOpp.requiredSkills.length > 0 && (
                <p>
                  <span className="font-semibold text-slate-900">Required Skills: </span>
                  {selectedOpp.requiredSkills.join(", ")}
                </p>
              )}
              {(selectedOpp.location || selectedOpp.workType) && (
                <p>
                  <span className="font-semibold text-slate-900">Location &amp; Mode: </span>
                  {[selectedOpp.location, selectedOpp.workType].filter(Boolean).join(" · ")}
                </p>
              )}
              {selectedOpp.deadline && (
                <p>
                  <span className="font-semibold text-slate-900">Deadline: </span>
                  {selectedOpp.deadline}
                </p>
              )}
              <p>
                <span className="font-semibold text-slate-900">Application Link: </span>
                {selectedOpp.sourceType === "external-portal" &&
                isSafeHttpUrl(selectedOpp.externalUrl) ? (
                  <a
                    href={selectedOpp.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline"
                  >
                    <span>Visit Official Portal</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <span className="text-slate-600">
                    Visit official portal to search for opportunities
                  </span>
                )}
              </p>
              {selectedOpp.sourceType === "demo" && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs text-amber-900 space-y-2">
                  <p>
                    {selectedOpp.sampleNotice ||
                      "This entry is marked Demonstration Data to illustrate typical entry-level skill expectations."}
                    {" "}No employer name, live vacancy, deadline, or direct application link is
                    invented.
                  </p>
                  {selectedOpp.portalLinks && selectedOpp.portalLinks.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {selectedOpp.portalLinks
                        .filter((pl) => isSafeHttpUrl(pl.url))
                        .map((pl) => (
                          <a
                            key={pl.url}
                            href={pl.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-md bg-white border border-blue-200 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-600 hover:text-white transition-colors"
                          >
                            <span>{pl.label}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-navy-950">
                    Gemini AI Readiness &amp; Prep Guide
                  </h3>
                  <p className="text-xs text-slate-500">
                    Compare against your saved skills ({profile.skills.join(", ") || "none"})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRunAiPrepCheck(selectedOpp)}
                  disabled={prepLoading}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs disabled:opacity-60 cursor-pointer"
                >
                  {prepLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>{prepGuidance ? "Refresh AI Prep" : "Generate AI Prep Plan"}</span>
                </button>
              </div>

              {Boolean(prepError) && (
                <AiErrorFallbackCard
                  error={prepError}
                  onRetry={() => handleRunAiPrepCheck(selectedOpp)}
                  loading={prepLoading}
                />
              )}

              {prepGuidance && (
                <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-semibold text-blue-700">Readiness Summary</h4>
                    <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-line">
                      {prepGuidance.summaryAnswer}
                    </p>
                  </div>

                  {prepGuidance.skillRecommendations?.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-slate-200">
                      <h4 className="text-xs font-semibold text-blue-700">
                        Skill Recommendations
                      </h4>
                      <ul className="space-y-1.5">
                        {prepGuidance.skillRecommendations.map((rec, idx) => (
                          <li key={idx} className="text-xs sm:text-sm text-slate-700">
                            <span className="font-semibold text-slate-900">
                              {rec.skill} ({rec.priority}):{" "}
                            </span>
                            {rec.reason}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="space-y-2 pt-2 border-t border-slate-200">
                    <h4 className="text-xs font-semibold text-blue-700">
                      Actionable Prep Tasks
                    </h4>
                    <ul className="space-y-1.5">
                      {prepGuidance.actionSteps.map((step, idx) => (
                        <li key={idx} className="text-xs sm:text-sm text-slate-700">
                          <span className="font-semibold text-slate-900">{step.stepTitle}: </span>
                          {step.detail}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <p className="text-xs text-slate-500 border-t border-slate-200 pt-2.5">
                    {prepGuidance.disclaimer}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
