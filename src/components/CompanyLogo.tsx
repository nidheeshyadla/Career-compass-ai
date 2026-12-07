import React from "react";
import { BriefcaseBusiness, GraduationCap, Landmark } from "lucide-react";

interface CompanyLogoProps {
  organization?: string;
  isSample?: boolean;
  size?: "sm" | "md" | "lg";
}

const SIZE_CLASSES: Record<NonNullable<CompanyLogoProps["size"]>, string> = {
  sm: "w-8 h-8 rounded-lg text-xs",
  md: "w-10 h-10 rounded-xl text-xs",
  lg: "w-12 h-12 rounded-xl text-sm",
};

function getInitials(name: string): string {
  const words = name
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "CO";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export const CompanyLogo: React.FC<CompanyLogoProps> = ({
  organization,
  isSample = false,
  size = "md",
}) => {
  const boxClass = SIZE_CLASSES[size];
  const raw = (organization || "").trim();
  const org = raw.toLowerCase();

  if (isSample || !raw) {
    return (
      <div
        aria-label="Sample role template"
        className={`${boxClass} shrink-0 inline-flex items-center justify-center bg-blue-50 text-blue-700 border border-blue-200`}
      >
        <BriefcaseBusiness className="w-4 h-4" />
      </div>
    );
  }

  if (org.includes("google")) {
    return (
      <div
        aria-label={`${raw} logo`}
        className={`${boxClass} shrink-0 inline-flex items-center justify-center bg-white border border-slate-200 shadow-xs`}
      >
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
          />
        </svg>
      </div>
    );
  }

  if (org.includes("microsoft")) {
    return (
      <div
        aria-label={`${raw} logo`}
        className={`${boxClass} shrink-0 inline-flex items-center justify-center bg-white border border-slate-200 shadow-xs`}
      >
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <rect x="2" y="2" width="9.2" height="9.2" fill="#F25022" />
          <rect x="12.8" y="2" width="9.2" height="9.2" fill="#7FBA00" />
          <rect x="2" y="12.8" width="9.2" height="9.2" fill="#00A4EF" />
          <rect x="12.8" y="12.8" width="9.2" height="9.2" fill="#FFB900" />
        </svg>
      </div>
    );
  }

  if (org === "tcs" || org.includes("tata consultancy")) {
    return (
      <div
        aria-label={`${raw} logo`}
        className={`${boxClass} shrink-0 inline-flex items-center justify-center bg-gradient-to-br from-[#0F2B5B] to-[#2563EB] text-white font-display font-bold tracking-tight border border-blue-800/30 shadow-xs`}
      >
        TCS
      </div>
    );
  }

  if (org.includes("github")) {
    return (
      <div
        aria-label={`${raw} logo`}
        className={`${boxClass} shrink-0 inline-flex items-center justify-center bg-slate-900 text-white border border-slate-800 shadow-xs`}
      >
        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
          <path d="M12 1.5A10.5 10.5 0 0 0 8.68 22c.53.1.72-.23.72-.5v-1.76c-2.92.63-3.54-1.24-3.54-1.24-.48-1.21-1.17-1.53-1.17-1.53-.96-.65.07-.64.07-.64 1.06.08 1.62 1.09 1.62 1.09.94 1.62 2.47 1.15 3.07.88.1-.68.37-1.15.67-1.42-2.33-.26-4.78-1.17-4.78-5.19 0-1.15.41-2.09 1.08-2.82-.11-.27-.47-1.33.1-2.78 0 0 .88-.28 2.89 1.08a10 10 0 0 1 5.26 0c2-1.36 2.89-1.08 2.89-1.08.57 1.45.21 2.51.1 2.78.67.73 1.08 1.67 1.08 2.82 0 4.03-2.45 4.92-4.79 5.18.38.33.71.97.71 1.96v2.9c0 .28.19.61.73.5A10.5 10.5 0 0 0 12 1.5z" />
        </svg>
      </div>
    );
  }

  if (org.includes("amazon") || org.includes("aws")) {
    return (
      <div
        aria-label={`${raw} logo`}
        className={`${boxClass} shrink-0 inline-flex items-center justify-center bg-[#232F3E] text-[#FF9900] font-display font-bold border border-slate-700 shadow-xs`}
      >
        AWS
      </div>
    );
  }

  if (org.includes("kaggle")) {
    return (
      <div
        aria-label={`${raw} logo`}
        className={`${boxClass} shrink-0 inline-flex items-center justify-center bg-sky-50 text-[#20BEFF] font-display font-extrabold border border-sky-200 shadow-xs`}
      >
        k
      </div>
    );
  }

  if (org.includes("freecodecamp")) {
    return (
      <div
        aria-label={`${raw} logo`}
        className={`${boxClass} shrink-0 inline-flex items-center justify-center bg-[#0A0A23] text-white font-mono font-bold border border-slate-800 shadow-xs`}
      >
        {"</>"}
      </div>
    );
  }

  if (org.includes("major league hacking") || org.includes("mlh")) {
    return (
      <div
        aria-label={`${raw} logo`}
        className={`${boxClass} shrink-0 inline-flex items-center justify-center bg-rose-600 text-white font-display font-bold border border-rose-700 shadow-xs`}
      >
        MLH
      </div>
    );
  }

  if (org.includes("outreachy")) {
    return (
      <div
        aria-label={`${raw} logo`}
        className={`${boxClass} shrink-0 inline-flex items-center justify-center bg-emerald-600 text-white font-display font-bold border border-emerald-700 shadow-xs`}
      >
        OR
      </div>
    );
  }

  if (org.includes("aicte")) {
    return (
      <div
        aria-label={`${raw} logo`}
        className={`${boxClass} shrink-0 inline-flex items-center justify-center bg-blue-50 text-blue-700 border border-blue-200 shadow-xs`}
      >
        <GraduationCap className="w-5 h-5" />
      </div>
    );
  }

  if (org.includes("ncs") || org.includes("ministry of labour")) {
    return (
      <div
        aria-label={`${raw} logo`}
        className={`${boxClass} shrink-0 inline-flex items-center justify-center bg-indigo-50 text-indigo-700 border border-indigo-200 shadow-xs`}
      >
        <Landmark className="w-5 h-5" />
      </div>
    );
  }

  // Fallback initial avatar icon for any other organization
  return (
    <div
      aria-label={`${raw} avatar`}
      className={`${boxClass} shrink-0 inline-flex items-center justify-center bg-blue-50 text-blue-700 font-display font-bold border border-blue-200`}
    >
      {getInitials(raw)}
    </div>
  );
};
