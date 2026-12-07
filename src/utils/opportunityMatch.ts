import { findBranchMetadata } from "../data/careerDomains";
import type { CareerProfile, Opportunity } from "../types";

export interface OpportunityMatchAnalysis {
  matchTier: "Strong Profile Match" | "Good Profile Match" | "Exploratory Match";
  sortScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  reasons: string[];
}

function normalize(text: string): string {
  return text.trim().toLowerCase();
}

function skillsMatch(userSkill: string, reqSkill: string): boolean {
  const u = normalize(userSkill);
  const r = normalize(reqSkill);
  if (!u || !r) return false;
  return u === r || u.includes(r) || r.includes(u);
}

export function analyzeOpportunityMatch(
  opp: Opportunity,
  profile: CareerProfile
): OpportunityMatchAnalysis {
  const reqSkills = Array.isArray(opp.requiredSkills) ? opp.requiredSkills : [];
  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const req of reqSkills) {
    const found = profile.skills.some((u) => skillsMatch(u, req));
    if (found) {
      matchedSkills.push(req);
    } else {
      missingSkills.push(req);
    }
  }

  const skillRatio = reqSkills.length > 0 ? matchedSkills.length / reqSkills.length : 0;

  const oppText = normalize(
    `${opp.title} ${opp.domain} ${opp.opportunityCategory ?? ""} ${opp.category} ${opp.summary}`
  );
  const roleTokens = normalize(profile.targetRole)
    .split(/[\s/,&-]+/)
    .filter((t) => t.length >= 3 && !["junior", "intern", "entry", "level", "role"].includes(t));

  const matchedRoleTokens = roleTokens.filter((token) => oppText.includes(token));
  const matchedInterests = profile.interests.filter((interest) => {
    const tokens = normalize(interest)
      .split(/[\s/,&-]+/)
      .filter((t) => t.length >= 3);
    return tokens.some((t) => oppText.includes(t));
  });

  // Branch & Domain affinity
  const branchMeta = findBranchMetadata(profile.branch);
  const branchTokens = normalize(profile.branch)
    .split(/[\s/,()&-]+/)
    .filter((t) => t.length >= 3 && !["and", "engineering"].includes(t));
  const branchDomainMatch =
    Boolean(
      branchMeta &&
        (branchMeta.relatedDomains.some((d) => normalize(d) === normalize(opp.domain)) ||
          (opp.opportunityCategory &&
            branchMeta.suggestedCategories.includes(opp.opportunityCategory)))
    ) || branchTokens.some((t) => oppText.includes(t));

  // Work Type alignment
  const workTypeAligned =
    !opp.workType || profile.workType === "Open to All" || profile.workType === opp.workType;

  const reasons: string[] = [];

  if (reqSkills.length > 0 && matchedSkills.length > 0) {
    reasons.push(
      `Matches ${matchedSkills.length} of ${reqSkills.length} listed skills (${matchedSkills.join(
        ", "
      )}).`
    );
  } else if (reqSkills.length > 0) {
    reasons.push(
      `Covers skills to build next (${reqSkills.slice(0, 3).join(", ")}), making it a helpful learning target.`
    );
  }

  if (branchDomainMatch) {
    reasons.push(
      `Directly matches your selected career domain (${profile.branch || opp.domain}).`
    );
  } else if (matchedRoleTokens.length > 0 || matchedInterests.length > 0) {
    const interestPhrase =
      matchedInterests.length > 0
        ? ` and your interest in ${matchedInterests.slice(0, 2).join(" & ")}`
        : "";
    reasons.push(`Aligns with your target role (${profile.targetRole})${interestPhrase}.`);
  } else {
    reasons.push(
      `Explores ${opp.domain}, which broadens exposure beyond your primary ${profile.targetRole} track.`
    );
  }

  if (opp.workType) {
    if (workTypeAligned) {
      reasons.push(
        profile.workType === "Open to All"
          ? `Fits your flexible work preference (${opp.workType}).`
          : `Matches your preferred ${profile.workType} work mode.`
      );
    } else {
      reasons.push(
        `Listed as ${opp.workType} (your profile currently prefers ${profile.workType}).`
      );
    }
  }

  if (profile.branch.trim() && profile.educationLevel.trim() && !branchDomainMatch) {
    reasons.push(
      `Evaluate alongside your ${profile.educationLevel} stage in ${profile.branch}.`
    );
  }

  const branchBoost = branchDomainMatch ? 30 : 0;
  const roleBoost = matchedRoleTokens.length > 0 ? 25 : 0;
  const interestBoost = matchedInterests.length > 0 ? 15 : 0;
  const workBoost = workTypeAligned ? 10 : 0;
  const sortScore = Math.round(skillRatio * 40 + branchBoost + roleBoost + interestBoost + workBoost);

  let matchTier: OpportunityMatchAnalysis["matchTier"] = "Exploratory Match";
  if (
    sortScore >= 60 ||
    (branchDomainMatch && (matchedSkills.length >= 1 || roleBoost > 0)) ||
    (skillRatio >= 0.5 && (roleBoost > 0 || interestBoost > 0))
  ) {
    matchTier = "Strong Profile Match";
  } else if (sortScore >= 30 || matchedSkills.length >= 1 || branchDomainMatch) {
    matchTier = "Good Profile Match";
  }

  return {
    matchTier,
    sortScore,
    matchedSkills,
    missingSkills,
    reasons,
  };
}
