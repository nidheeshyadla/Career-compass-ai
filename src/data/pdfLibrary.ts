import type { CoursePdfMaterialCategory, CoursePdfMaterialType, CoursePdfResource } from "../types";

export interface PdfBranchCatalogItem {
  id: string;
  name: string;
  shortLabel: string;
  description: string;
  cardBg: string;
  iconBg: string;
  badgeText: string;
  isCustom?: boolean;
  customDocId?: string;
}

export const CORE_PDF_BRANCHES: PdfBranchCatalogItem[] = [
  {
    id: "cse",
    name: "Computer Science Engineering (CSE)",
    shortLabel: "CSE",
    description: "DSA, OS, DBMS, Computer Networks, Compiler Design & Software Engineering",
    cardBg: "bg-[#EAF3FF] border-blue-200/80 dark:bg-blue-950/45 dark:border-blue-800/70",
    iconBg: "bg-[#155EEF] text-white",
    badgeText: "text-[#155EEF] dark:text-sky-300",
  },
  {
    id: "cse-aiml",
    name: "Computer Science Engineering – Artificial Intelligence and Machine Learning (CSE-AIML)",
    shortLabel: "CSE-AIML",
    description: "Machine Learning, Deep Learning, NLP, Neural Networks & Python AI",
    cardBg: "bg-[#F0E7FF] border-purple-200/80 dark:bg-purple-950/45 dark:border-purple-800/70",
    iconBg: "bg-purple-600 text-white",
    badgeText: "text-purple-700 dark:text-purple-300",
  },
  {
    id: "it",
    name: "Information Technology (IT)",
    shortLabel: "IT",
    description: "Web Technologies, Cloud Computing, Information Security & Data Systems",
    cardBg: "bg-[#DFF6FF] border-sky-200/80 dark:bg-sky-950/45 dark:border-sky-800/70",
    iconBg: "bg-sky-600 text-white",
    badgeText: "text-sky-700 dark:text-sky-300",
  },
  {
    id: "ece",
    name: "Electronics and Communication Engineering (ECE)",
    shortLabel: "ECE",
    description: "Digital Electronics, Signals & Systems, VLSI, Embedded & Communications",
    cardBg: "bg-[#E8F0FE] border-indigo-200/80 dark:bg-indigo-950/45 dark:border-indigo-800/70",
    iconBg: "bg-indigo-600 text-white",
    badgeText: "text-indigo-700 dark:text-indigo-300",
  },
  {
    id: "eee",
    name: "Electrical and Electronics Engineering (EEE)",
    shortLabel: "EEE",
    description: "Power Systems, Control Systems, Electrical Machines & Power Electronics",
    cardBg: "bg-[#FFF0DF] border-amber-200/80 dark:bg-amber-950/45 dark:border-amber-800/70",
    iconBg: "bg-amber-500 text-white",
    badgeText: "text-amber-700 dark:text-amber-300",
  },
  {
    id: "mech",
    name: "Mechanical Engineering",
    shortLabel: "Mechanical",
    description: "Thermodynamics, Fluid Mechanics, Strength of Materials, CAD/CAM & Design",
    cardBg: "bg-[#FFEDE6] border-orange-200/80 dark:bg-orange-950/45 dark:border-orange-800/70",
    iconBg: "bg-orange-600 text-white",
    badgeText: "text-orange-700 dark:text-orange-300",
  },
  {
    id: "civil",
    name: "Civil Engineering",
    shortLabel: "Civil",
    description: "Structural Analysis, Geotechnical, Surveying, Concrete & Transportation",
    cardBg: "bg-[#DDF8E9] border-emerald-200/80 dark:bg-emerald-950/45 dark:border-emerald-800/70",
    iconBg: "bg-emerald-600 text-white",
    badgeText: "text-emerald-700 dark:text-emerald-300",
  },
  {
    id: "chem",
    name: "Chemical Engineering",
    shortLabel: "Chemical",
    description: "Mass Transfer, Heat Transfer, Reaction Engineering & Process Control",
    cardBg: "bg-[#E6FAF7] border-teal-200/80 dark:bg-teal-950/45 dark:border-teal-800/70",
    iconBg: "bg-teal-600 text-white",
    badgeText: "text-teal-700 dark:text-teal-300",
  },
  {
    id: "biotech",
    name: "Biotechnology",
    shortLabel: "Biotech",
    description: "Molecular Biology, Bioprocess Engineering, Genetics & Bioinformatics",
    cardBg: "bg-[#FFE8F0] border-rose-200/80 dark:bg-rose-950/45 dark:border-rose-800/70",
    iconBg: "bg-rose-600 text-white",
    badgeText: "text-rose-700 dark:text-rose-300",
  },
  {
    id: "agri",
    name: "Agricultural Engineering",
    shortLabel: "Agri Engg",
    description: "Farm Machinery, Soil & Water Conservation, Irrigation & Post-Harvest Tech",
    cardBg: "bg-[#ECFCCB] border-lime-300/80 dark:bg-lime-950/45 dark:border-lime-800/70",
    iconBg: "bg-lime-600 text-white",
    badgeText: "text-lime-700 dark:text-lime-300",
  },
  {
    id: "other",
    name: "Other Engineering Branches",
    shortLabel: "Other",
    description: "Interdisciplinary, Aerospace, Metallurgy, Mining, Mechatronics & General Engg",
    cardBg: "bg-[#F1F5F9] border-slate-200/90 dark:bg-slate-800/70 dark:border-slate-700",
    iconBg: "bg-slate-700 text-white",
    badgeText: "text-slate-700 dark:text-slate-300",
  },
];

export const PDF_MATERIAL_CATEGORIES: CoursePdfMaterialCategory[] = [
  "Complete subject notes",
  "Module-wise notes",
  "Unit-wise PDFs",
  "Important questions",
  "Previous question papers",
  "Model question papers",
  "2-mark questions and answers",
  "10-mark questions and answers",
  "Programming examples",
  "Laboratory manuals",
  "Practical records",
  "Assignments",
  "Practice exercises",
  "Revision notes",
  "Syllabus documents",
];

export const REGULATION_OPTIONS = [
  "R23",
  "R22",
  "R20",
  "R19",
  "R18",
  "Autonomous / University",
  "AICTE Model Curriculum",
];

export const SEMESTER_OPTIONS = [
  "Semester 1",
  "Semester 2",
  "Semester 3",
  "Semester 4",
  "Semester 5",
  "Semester 6",
  "Semester 7",
  "Semester 8",
];

export const ACADEMIC_YEAR_OPTIONS = ["1st Year", "2nd Year", "3rd Year", "4th Year"];

export const COURSE_CATEGORIES = [
  "Core Engineering",
  "Programming & DSA",
  "AI & Data Science",
  "Systems & Networks",
  "Electronics & Hardware",
  "Mechanical & Civil Core",
  "Chemical, Biotech & Agri",
  "Mathematics & Aptitude",
  "Placement Preparation",
];

const LEGACY_MATERIAL_MAP: Record<string, CoursePdfMaterialCategory> = {
  "subject-wise notes": "Complete subject notes",
  "unit-wise study materials": "Unit-wise PDFs",
  "lab manuals": "Laboratory manuals",
};

export function normalizeMaterialCategory(value: string): string {
  const clean = value.trim().toLowerCase();
  return LEGACY_MATERIAL_MAP[clean] || value.trim();
}

export function normalizePdfBranchName(rawBranch: string): string {
  const clean = rawBranch.trim();
  if (!clean) return CORE_PDF_BRANCHES[0].name;
  const lower = clean.toLowerCase();
  if (
    (lower.includes("artificial intelligence") && lower.includes("machine learning")) ||
    lower.includes("aiml") ||
    lower.includes("ai & ml") ||
    lower.includes("ai/ml")
  ) {
    return CORE_PDF_BRANCHES[1].name;
  }
  const exact = CORE_PDF_BRANCHES.find(
    (b) => b.name.toLowerCase() === lower || b.shortLabel.toLowerCase() === lower
  );
  if (exact) return exact.name;
  if (lower.includes("computer science") || lower === "cse") return CORE_PDF_BRANCHES[0].name;
  if (lower.includes("information technology") || lower === "it") return CORE_PDF_BRANCHES[2].name;
  if (lower.includes("electronics and communication") || lower === "ece")
    return CORE_PDF_BRANCHES[3].name;
  if (lower.includes("electrical") || lower === "eee") return CORE_PDF_BRANCHES[4].name;
  if (lower.includes("mechanical")) return CORE_PDF_BRANCHES[5].name;
  if (lower.includes("civil")) return CORE_PDF_BRANCHES[6].name;
  if (lower.includes("chemical")) return CORE_PDF_BRANCHES[7].name;
  if (lower.includes("biotech")) return CORE_PDF_BRANCHES[8].name;
  if (lower.includes("agri")) return CORE_PDF_BRANCHES[9].name;
  return clean;
}

export function isPdfDocumentAccessible(pdf: CoursePdfResource): boolean {
  return (
    pdf.isAvailable === true &&
    typeof pdf.downloadUrl === "string" &&
    pdf.downloadUrl.startsWith("https://") &&
    typeof pdf.storagePath === "string" &&
    pdf.storagePath.trim().length > 0 &&
    Number(pdf.sizeBytes) > 0
  );
}

export function isValidPdfMaterialType(value: string): value is CoursePdfMaterialType {
  return (
    PDF_MATERIAL_CATEGORIES.includes(value as CoursePdfMaterialCategory) ||
    value === "Subject-wise Notes" ||
    value === "Unit-wise Study Materials" ||
    value === "Lab Manuals"
  );
}
