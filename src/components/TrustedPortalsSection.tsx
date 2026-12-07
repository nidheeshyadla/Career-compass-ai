import React from "react";
import { Building2, ExternalLink, GraduationCap, Landmark } from "lucide-react";
import { inferRelevantCategories, OPPORTUNITY_CATEGORIES_LIST } from "../data/careerDomains";
import { TRUSTED_OPPORTUNITY_PORTALS } from "../data/opportunities";
import { isSafeHttpUrl } from "../services/api";
import type { CareerProfile } from "../types";

interface TrustedPortalsSectionProps {
  variant?: "full" | "compact";
  title?: string;
  subtitle?: string;
  profile?: CareerProfile;
  selectedCategory?: string;
  onSelectCategory?: (category: string) => void;
}

export const TrustedPortalsSection: React.FC<TrustedPortalsSectionProps> = ({
  variant = "full",
  title = "Official Opportunity Portals",
  subtitle = "Verified public career and internship portals across all engineering and graduate tracks. Visit any official portal directly for live vacancies, eligibility, and closing dates.",
  profile,
  selectedCategory,
  onSelectCategory,
}) => {
  const recommendedCategories = React.useMemo(() => {
    if (!profile) return [];
    return inferRelevantCategories(profile.targetRole, profile.branch, profile.interests);
  }, [profile]);

  if (variant === "compact") {
    return (
      <div className="pt-3 border-t border-amber-200/80 space-y-2.5">
        <p className="text-xs font-semibold text-navy-950">{title}</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {TRUSTED_OPPORTUNITY_PORTALS.map((portal) => {
            const safe = isSafeHttpUrl(portal.url);
            return (
              <div
                key={portal.id}
                className="rounded-lg bg-white border border-slate-200 p-3 flex flex-col justify-between gap-2.5"
              >
                <div>
                  <p className="text-xs font-semibold text-navy-950">{portal.name}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{portal.scope}</p>
                </div>
                {safe ? (
                  <a
                    href={portal.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs transition-colors whitespace-nowrap"
                  >
                    <span>Visit Official Portal</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ) : (
                  <span className="text-xs text-slate-500">Official link unavailable</span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <section
      aria-labelledby="trusted-portals-heading"
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-blue-600 shrink-0" />
            <h2 id="trusted-portals-heading" className="text-lg font-bold text-navy-950">
              {title}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">{subtitle}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {TRUSTED_OPPORTUNITY_PORTALS.map((portal, idx) => {
          const safe = isSafeHttpUrl(portal.url);
          const isAicte = portal.id.includes("aicte");
          const PortalIcon = isAicte ? GraduationCap : idx === 0 ? Landmark : Building2;
          const badgeTone = isAicte
            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
            : idx === 0
            ? "bg-blue-50 text-blue-700 border-blue-200"
            : "bg-indigo-50 text-indigo-700 border-indigo-200";
          return (
            <article
              key={portal.id}
              className="rounded-2xl bg-slate-50/75 p-4 flex flex-col justify-between gap-4 border border-slate-200/80 hover:border-blue-200 hover:bg-white transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-blue-700">{portal.scope}</p>
                  <span
                    className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${badgeTone}`}
                  >
                    <PortalIcon className="w-4 h-4" />
                  </span>
                </div>
                <h3 className="text-base font-semibold text-navy-950">{portal.name}</h3>
                <p className="text-xs text-slate-500">{portal.organization}</p>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed pt-1">
                  {portal.description}
                </p>
              </div>

              {safe ? (
                <a
                  href={portal.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs transition-colors whitespace-nowrap"
                >
                  <span>Visit Official Portal</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <span className="text-xs font-medium text-slate-500">
                  Official link unavailable
                </span>
              )}
            </article>
          );
        })}
      </div>

      {/* Category Quick Explorer across all 18 Engineering & Job Categories */}
      {onSelectCategory && (
        <div className="pt-4 border-t border-slate-100 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-navy-950">
              Official Portal Categories ({OPPORTUNITY_CATEGORIES_LIST.length} Tracks)
              {profile?.branch ? ` · Highlighted for ${profile.branch}` : ""}
            </p>
            {selectedCategory && selectedCategory !== "All" && (
              <button
                type="button"
                onClick={() => onSelectCategory("All")}
                className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                Show All Categories
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {OPPORTUNITY_CATEGORIES_LIST.map((cat) => {
              const active = selectedCategory === cat;
              const isHighlighted = recommendedCategories.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onSelectCategory(active ? "All" : cat)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-blue-600 text-white shadow-xs"
                      : isHighlighted
                      ? "border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100"
                      : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
