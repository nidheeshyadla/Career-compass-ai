import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  Bookmark,
  BookmarkCheck,
  BookMarked,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Cpu,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FilePlus2,
  FileText,
  Filter,
  FlaskConical,
  FolderOpen,
  Globe,
  HardDrive,
  Layers,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Sprout,
  Trash2,
  Upload,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import {
  ACADEMIC_YEAR_OPTIONS,
  CORE_PDF_BRANCHES,
  COURSE_CATEGORIES,
  isPdfDocumentAccessible,
  normalizeMaterialCategory,
  normalizePdfBranchName,
  PDF_MATERIAL_CATEGORIES,
  REGULATION_OPTIONS,
  SEMESTER_OPTIONS,
  type PdfBranchCatalogItem,
} from "../data/pdfLibrary";
import type {
  CareerProfile,
  CoursePdfMaterialType,
  CoursePdfRequest,
  CoursePdfResource,
  PdfBranchRecord,
  PdfRequestStatus,
  PdfSemesterRecord,
  PdfSubjectRecord,
  UserPdfRoleInfo,
} from "../types";

export const PDF_MATERIAL_TYPES = PDF_MATERIAL_CATEGORIES;
export { ACADEMIC_YEAR_OPTIONS, COURSE_CATEGORIES, REGULATION_OPTIONS, SEMESTER_OPTIONS };

export interface PdfLibraryFilterState {
  search: string;
  branch: string;
  regulation: string;
  academicYear: string;
  semester: string;
  subject: string;
  moduleUnit: string;
  materialType: string;
  courseCategory: string;
}

export function filterCoursePdfs(
  pdfs: CoursePdfResource[],
  filters: PdfLibraryFilterState,
  includeUnpublished = false
): CoursePdfResource[] {
  const q = filters.search.trim().toLowerCase();
  return pdfs.filter((pdf) => {
    if (!includeUnpublished && !isPdfDocumentAccessible(pdf)) {
      return false;
    }
    if (filters.branch !== "All") {
      const target = filters.branch.toLowerCase();
      const pdfBranch = pdf.branch.toLowerCase();
      if (pdfBranch !== target && normalizePdfBranchName(pdf.branch).toLowerCase() !== target) {
        return false;
      }
    }
    if (
      filters.regulation !== "All" &&
      (pdf.regulation || "").trim().toLowerCase() !== filters.regulation.toLowerCase()
    ) {
      return false;
    }
    if (filters.academicYear !== "All" && pdf.academicYear !== filters.academicYear) {
      return false;
    }
    if (filters.semester !== "All" && pdf.semester !== filters.semester) {
      return false;
    }
    if (
      filters.subject !== "All" &&
      pdf.subject.trim().toLowerCase() !== filters.subject.toLowerCase()
    ) {
      return false;
    }
    if (
      filters.moduleUnit !== "All" &&
      pdf.moduleUnit.trim().toLowerCase() !== filters.moduleUnit.toLowerCase()
    ) {
      return false;
    }
    if (filters.materialType !== "All") {
      const normalizedItemCat = normalizeMaterialCategory(pdf.materialType).toLowerCase();
      const normalizedFilterCat = normalizeMaterialCategory(filters.materialType).toLowerCase();
      if (
        pdf.materialType.toLowerCase() !== filters.materialType.toLowerCase() &&
        normalizedItemCat !== normalizedFilterCat
      ) {
        return false;
      }
    }
    if (filters.courseCategory !== "All" && pdf.courseCategory !== filters.courseCategory) {
      return false;
    }
    if (q) {
      const hay = [
        pdf.title,
        pdf.description,
        pdf.subject,
        pdf.branch,
        pdf.semester,
        pdf.regulation || "",
        pdf.moduleUnit,
        pdf.courseCategory,
        pdf.materialType,
        pdf.fileName,
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(ms: number): string {
  if (!ms) return "Recently uploaded";
  return new Date(ms).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

const BRANCH_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  cse: Cpu,
  "cse-aiml": Layers,
  it: Globe,
  ece: HardDrive,
  eee: Zap,
  mech: Wrench,
  civil: Layers,
  chem: FlaskConical,
  biotech: FlaskConical,
  agri: Sprout,
  other: BookOpen,
};

interface CoursePdfLibraryPageProps {
  currentUid: string;
  isAdmin: boolean;
  roleInfo?: UserPdfRoleInfo | null;
  profile: CareerProfile;
  coursePdfs: CoursePdfResource[];
  customBranches: PdfBranchRecord[];
  managedSubjects?: PdfSubjectRecord[];
  managedSemesters?: PdfSemesterRecord[];
  savedMaterialIds: string[];
  pdfRequests: CoursePdfRequest[];
  initialSearch?: string | null;
  onClearInitialSearch?: () => void;
  onToggleSaveMaterial: (pdfId: string) => void;
  onUploadPdf: (params: {
    file: File;
    title: string;
    description: string;
    branch: string;
    subject: string;
    semester: string;
    academicYear: string;
    regulation?: string;
    moduleUnit: string;
    courseCategory: string;
    materialType: CoursePdfMaterialType;
    isAvailable?: boolean;
    fulfillRequestId?: string;
    onProgress?: (pct: number) => void;
  }) => Promise<CoursePdfResource>;
  onEditPdf?: (params: {
    pdf: CoursePdfResource;
    title: string;
    description: string;
    branch: string;
    subject: string;
    semester: string;
    academicYear: string;
    regulation?: string;
    moduleUnit: string;
    courseCategory: string;
    materialType: CoursePdfMaterialType;
    isAvailable: boolean;
    replacementFile?: File | null;
    onProgress?: (pct: number) => void;
  }) => Promise<CoursePdfResource>;
  onTogglePublishPdf?: (pdf: CoursePdfResource, nextIsAvailable: boolean) => Promise<void>;
  onDeletePdf: (pdf: CoursePdfResource) => Promise<void>;
  onAddBranch?: (input: {
    name: string;
    shortLabel: string;
    description: string;
  }) => Promise<PdfBranchRecord>;
  onEditBranch?: (
    branchId: string,
    updates: { name?: string; shortLabel?: string; description?: string; isActive?: boolean }
  ) => Promise<void>;
  onDeleteBranch?: (branchId: string) => Promise<void>;
  onAddSubject?: (input: {
    name: string;
    code?: string;
    branch: string;
    semester: string;
    regulation?: string;
  }) => Promise<PdfSubjectRecord>;
  onEditSubject?: (
    subjectId: string,
    updates: {
      name?: string;
      code?: string;
      branch?: string;
      semester?: string;
      regulation?: string;
      isActive?: boolean;
    }
  ) => Promise<void>;
  onDeleteSubject?: (subjectId: string) => Promise<void>;
  onAddSemester?: (input: {
    name: string;
    academicYear: string;
    order: number;
  }) => Promise<PdfSemesterRecord>;
  onEditSemester?: (
    semesterId: string,
    updates: { name?: string; academicYear?: string; order?: number; isActive?: boolean }
  ) => Promise<void>;
  onDeleteSemester?: (semesterId: string) => Promise<void>;
  onSubmitPdfRequest: (input: {
    branch: string;
    regulation?: string;
    academicYear?: string;
    courseName: string;
    subjectName: string;
    semester: string;
    moduleUnit?: string;
    materialType: CoursePdfMaterialType;
    description: string;
  }) => Promise<CoursePdfRequest>;
  onUpdatePdfRequestStatus?: (
    requestId: string,
    status: PdfRequestStatus,
    options?: { adminNote?: string; fulfillWithPdf?: CoursePdfResource }
  ) => Promise<void>;
  onDeletePdfRequest: (requestId: string) => Promise<void>;
}

export const CoursePdfLibraryPage: React.FC<CoursePdfLibraryPageProps> = ({
  currentUid,
  isAdmin,
  roleInfo,
  profile,
  coursePdfs,
  customBranches,
  managedSubjects = [],
  managedSemesters = [],
  savedMaterialIds,
  pdfRequests,
  initialSearch,
  onClearInitialSearch,
  onToggleSaveMaterial,
  onUploadPdf,
  onEditPdf,
  onTogglePublishPdf,
  onDeletePdf,
  onAddBranch,
  onEditBranch,
  onDeleteBranch,
  onAddSubject,
  onEditSubject,
  onDeleteSubject,
  onAddSemester,
  onEditSemester,
  onDeleteSemester,
  onSubmitPdfRequest,
  onUpdatePdfRequestStatus,
  onDeletePdfRequest,
}) => {
  const canManageLibrary = isAdmin && (roleInfo ? roleInfo.isAdmin : true);
  const [activeTab, setActiveTab] = useState<"library" | "saved" | "requests" | "admin">("library");
  const [adminSection, setAdminSection] = useState<"pdfs" | "branches" | "subjects" | "semesters">(
    "pdfs"
  );
  const [filters, setFilters] = useState<PdfLibraryFilterState>({
    search: initialSearch || "",
    branch: "All",
    regulation: "All",
    academicYear: "All",
    semester: "All",
    subject: "All",
    moduleUnit: "All",
    materialType: "All",
    courseCategory: "All",
  });

  // Preview Modal & Download State
  const [previewPdf, setPreviewPdf] = useState<CoursePdfResource | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [actionAlert, setActionAlert] = useState<{ type: "error" | "success"; text: string } | null>(
    null
  );

  // Request Course PDF Modal
  const defaultBranch = normalizePdfBranchName(profile.branch || CORE_PDF_BRANCHES[0].name);
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [reqBranch, setReqBranch] = useState(defaultBranch);
  const [reqRegulation, setReqRegulation] = useState("R22");
  const [reqAcademicYear, setReqAcademicYear] = useState("2nd Year");
  const [reqCourseName, setReqCourseName] = useState("");
  const [reqSubjectName, setReqSubjectName] = useState("");
  const [reqSemester, setReqSemester] = useState("Semester 4");
  const [reqModuleUnit, setReqModuleUnit] = useState("Unit 1");
  const [reqMaterialType, setReqMaterialType] =
    useState<CoursePdfMaterialType>("Complete subject notes");
  const [reqDescription, setReqDescription] = useState("");
  const [reqSubmitting, setReqSubmitting] = useState(false);
  const [reqError, setReqError] = useState<string | null>(null);

  // Admin Upload PDF Modal
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [fulfillRequestId, setFulfillRequestId] = useState<string | undefined>(undefined);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [upTitle, setUpTitle] = useState("");
  const [upDescription, setUpDescription] = useState("");
  const [upBranch, setUpBranch] = useState(defaultBranch);
  const [upRegulation, setUpRegulation] = useState("R22");
  const [upSubject, setUpSubject] = useState("");
  const [upSemester, setUpSemester] = useState("Semester 4");
  const [upYear, setUpYear] = useState("2nd Year");
  const [upModuleUnit, setUpModuleUnit] = useState("Module 1 / Unit 1");
  const [upCategory, setUpCategory] = useState("Core Engineering");
  const [upMaterialType, setUpMaterialType] =
    useState<CoursePdfMaterialType>("Complete subject notes");
  const [upPublishImmediately, setUpPublishImmediately] = useState(true);
  const [upRightsConfirmed, setUpRightsConfirmed] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Admin Add / Edit Branch Modal State
  const [branchModalOpen, setBranchModalOpen] = useState(false);
  const [editingBranchId, setEditingBranchId] = useState<string | null>(null);
  const [newBranchName, setNewBranchName] = useState("");
  const [newBranchShort, setNewBranchShort] = useState("");
  const [newBranchDesc, setNewBranchDesc] = useState("");
  const [addingBranch, setAddingBranch] = useState(false);
  const [branchError, setBranchError] = useState<string | null>(null);

  // Admin Edit PDF Modal State
  const [editingPdf, setEditingPdf] = useState<CoursePdfResource | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editBranch, setEditBranch] = useState(defaultBranch);
  const [editRegulation, setEditRegulation] = useState("R22");
  const [editSubject, setEditSubject] = useState("");
  const [editSemester, setEditSemester] = useState("Semester 4");
  const [editYear, setEditYear] = useState("2nd Year");
  const [editModuleUnit, setEditModuleUnit] = useState("Module 1 / Unit 1");
  const [editCategory, setEditCategory] = useState("Core Engineering");
  const [editMaterialType, setEditMaterialType] =
    useState<CoursePdfMaterialType>("Complete subject notes");
  const [editIsAvailable, setEditIsAvailable] = useState(true);
  const [editReplacementFile, setEditReplacementFile] = useState<File | null>(null);
  const [editProgress, setEditProgress] = useState(0);
  const [savingEditPdf, setSavingEditPdf] = useState(false);
  const [editPdfError, setEditPdfError] = useState<string | null>(null);

  // Admin Subject Management Form State
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [subjName, setSubjName] = useState("");
  const [subjCode, setSubjCode] = useState("");
  const [subjBranch, setSubjBranch] = useState(defaultBranch);
  const [subjSemester, setSubjSemester] = useState("Semester 4");
  const [subjRegulation, setSubjRegulation] = useState("R22");
  const [subjectFilterBranch, setSubjectFilterBranch] = useState("All");
  const [savingSubject, setSavingSubject] = useState(false);
  const [subjectError, setSubjectError] = useState<string | null>(null);

  // Admin Semester Management Form State
  const [editingSemesterId, setEditingSemesterId] = useState<string | null>(null);
  const [semName, setSemName] = useState("");
  const [semAcademicYear, setSemAcademicYear] = useState("4th Year");
  const [semOrder, setSemOrder] = useState(9);
  const [savingSemester, setSavingSemester] = useState(false);
  const [semesterError, setSemesterError] = useState<string | null>(null);

  // Admin Link Published PDF to Request
  const [fulfillModalReq, setFulfillModalReq] = useState<CoursePdfRequest | null>(null);
  const [selectedFulfillPdfId, setSelectedFulfillPdfId] = useState("");
  const [adminStatusNote, setAdminStatusNote] = useState("");

  // Combined Branch Catalog (11 Core Branches + Admin-added branches)
  const allBranches = useMemo<PdfBranchCatalogItem[]>(() => {
    const customItems: PdfBranchCatalogItem[] = customBranches
      .filter((cb) => cb.isActive !== false)
      .map((cb) => ({
        id: `custom-${cb.id}`,
        name: cb.name,
        shortLabel: cb.shortLabel,
        description: cb.description || "Custom Engineering Branch Course Materials",
        cardBg: "bg-[#EEF2FF] border-indigo-200/80 dark:bg-indigo-950/45 dark:border-indigo-800/70",
        iconBg: "bg-[#155EEF] text-white",
        badgeText: "text-[#155EEF] dark:text-sky-300",
        isCustom: true,
        customDocId: cb.id,
      }));
    return [...CORE_PDF_BRANCHES, ...customItems];
  }, [customBranches]);

  const allBranchNames = useMemo(() => allBranches.map((b) => b.name), [allBranches]);

  // Combined Semesters (Default Semester 1-8 + Admin-managed Semesters)
  const allSemesterNames = useMemo(() => {
    const list: string[] = [...SEMESTER_OPTIONS];
    const seen = new Set(list.map((s) => s.toLowerCase()));
    const sortedManaged = [...managedSemesters]
      .filter((s) => s.isActive !== false)
      .sort((a, b) => a.order - b.order);
    sortedManaged.forEach((s) => {
      const clean = s.name.trim();
      if (clean && !seen.has(clean.toLowerCase())) {
        seen.add(clean.toLowerCase());
        list.push(clean);
      }
    });
    return list;
  }, [managedSemesters]);

  // Only published & accessible PDFs are shown in the student Browse Library & Saved Materials
  const publishedAccessiblePdfs = useMemo(
    () => coursePdfs.filter((p) => isPdfDocumentAccessible(p)),
    [coursePdfs]
  );

  // Dynamic filter option lists derived from actual uploaded PDFs + admin-managed catalog
  const availableRegulations = useMemo(() => {
    const set = new Set(REGULATION_OPTIONS);
    publishedAccessiblePdfs.forEach((p) => {
      if (p.regulation?.trim()) set.add(p.regulation.trim());
    });
    managedSubjects.forEach((s) => {
      if (s.regulation?.trim()) set.add(s.regulation.trim());
    });
    return Array.from(set);
  }, [publishedAccessiblePdfs, managedSubjects]);

  const availableSubjects = useMemo(() => {
    const set = new Set<string>();
    publishedAccessiblePdfs.forEach((p) => {
      if (
        filters.branch !== "All" &&
        p.branch.toLowerCase() !== filters.branch.toLowerCase() &&
        normalizePdfBranchName(p.branch).toLowerCase() !== filters.branch.toLowerCase()
      ) {
        return;
      }
      if (filters.semester !== "All" && p.semester !== filters.semester) return;
      if (p.subject.trim()) set.add(p.subject.trim());
    });
    managedSubjects
      .filter((s) => s.isActive !== false)
      .forEach((s) => {
        if (
          filters.branch !== "All" &&
          s.branch.toLowerCase() !== filters.branch.toLowerCase() &&
          normalizePdfBranchName(s.branch).toLowerCase() !== filters.branch.toLowerCase()
        ) {
          return;
        }
        if (filters.semester !== "All" && s.semester !== filters.semester) return;
        if (s.name.trim()) set.add(s.name.trim());
      });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [publishedAccessiblePdfs, managedSubjects, filters.branch, filters.semester]);

  const availableModules = useMemo(() => {
    const set = new Set<string>();
    publishedAccessiblePdfs.forEach((p) => {
      if (
        filters.branch !== "All" &&
        p.branch.toLowerCase() !== filters.branch.toLowerCase() &&
        normalizePdfBranchName(p.branch).toLowerCase() !== filters.branch.toLowerCase()
      ) {
        return;
      }
      if (filters.subject !== "All" && p.subject.toLowerCase() !== filters.subject.toLowerCase()) {
        return;
      }
      if (p.moduleUnit.trim()) set.add(p.moduleUnit.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [publishedAccessiblePdfs, filters.branch, filters.subject]);

  const filteredPublishedPdfs = useMemo(
    () => filterCoursePdfs(publishedAccessiblePdfs, filters, false),
    [publishedAccessiblePdfs, filters]
  );

  const allSavedPdfs = useMemo(
    () => publishedAccessiblePdfs.filter((p) => savedMaterialIds.includes(p.id)),
    [publishedAccessiblePdfs, savedMaterialIds]
  );

  const filteredSavedPdfs = useMemo(
    () => filterCoursePdfs(allSavedPdfs, filters, false),
    [allSavedPdfs, filters]
  );

  const displayedPdfs = activeTab === "saved" ? filteredSavedPdfs : filteredPublishedPdfs;

  const branchCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const pdf of publishedAccessiblePdfs) {
      const directKey = pdf.branch.toLowerCase();
      counts[directKey] = (counts[directKey] || 0) + 1;
      const normKey = normalizePdfBranchName(pdf.branch).toLowerCase();
      if (normKey !== directKey) {
        counts[normKey] = (counts[normKey] || 0) + 1;
      }
    }
    return counts;
  }, [publishedAccessiblePdfs]);

  const myRequests = useMemo(
    () => pdfRequests.filter((r) => r.uid === currentUid),
    [pdfRequests, currentUid]
  );

  const openPreviewModal = (pdf: CoursePdfResource) => {
    setActionAlert(null);
    if (!isPdfDocumentAccessible(pdf)) {
      setActionAlert({
        type: "error",
        text: `"${pdf.title}" is currently unavailable or awaiting administrator publication.`,
      });
      return;
    }
    setPreviewError(null);
    setPreviewLoading(true);
    setPreviewPdf(pdf);
  };

  const handleRealDownload = async (pdf: CoursePdfResource) => {
    setActionAlert(null);
    if (!isPdfDocumentAccessible(pdf)) {
      setActionAlert({
        type: "error",
        text: `Download unavailable: "${pdf.title}" does not have an accessible published PDF file.`,
      });
      return;
    }
    setDownloadingId(pdf.id);
    try {
      const response = await fetch(pdf.downloadUrl);
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          throw new Error("Access denied while downloading this PDF from Firebase Storage.");
        }
        throw new Error(`PDF file unavailable (status ${response.status}).`);
      }
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = pdf.fileName || `${pdf.title.replace(/[^a-zA-Z0-9._-]/g, "_")}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
      setActionAlert({
        type: "success",
        text: `Downloaded "${pdf.fileName || pdf.title}".`,
      });
    } catch {
      // Fallback: direct Firebase Storage download URL in new tab if browser CORS blocks XHR blob
      const anchor = document.createElement("a");
      anchor.href = pdf.downloadUrl;
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
      anchor.download = pdf.fileName || "course-material.pdf";
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    } finally {
      setDownloadingId(null);
    }
  };

  const openUploadModal = (request?: CoursePdfRequest) => {
    if (!canManageLibrary) {
      setActionAlert({
        type: "error",
        text: "Access denied: Only authorized administrators can upload and publish Course PDFs.",
      });
      return;
    }
    setUploadError(null);
    setUploadProgress(0);
    setUploadFile(null);
    setUpRightsConfirmed(false);
    setUpPublishImmediately(true);
    if (request) {
      setFulfillRequestId(request.id);
      setUpTitle(`${request.subjectName} — ${request.materialType}`);
      setUpBranch(request.branch || defaultBranch);
      setUpRegulation(request.regulation || "R22");
      setUpYear(request.academicYear || "2nd Year");
      setUpSubject(request.subjectName);
      setUpSemester(request.semester);
      setUpModuleUnit(request.moduleUnit || "Unit 1");
      setUpMaterialType(request.materialType);
      setUpDescription(request.description || `${request.courseName} authorized study PDF`);
    } else {
      setFulfillRequestId(undefined);
      setUpTitle("");
      setUpSubject("");
      setUpDescription("");
      setUpBranch(filters.branch !== "All" ? filters.branch : defaultBranch);
      setUpRegulation(filters.regulation !== "All" ? filters.regulation : "R22");
      setUpSemester(filters.semester !== "All" ? filters.semester : "Semester 4");
      setUpYear(filters.academicYear !== "All" ? filters.academicYear : "2nd Year");
      setUpModuleUnit("Module 1 / Unit 1");
    }
    setUploadModalOpen(true);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageLibrary) {
      setUploadError("Unauthorized: Only authorized administrators can upload PDFs.");
      return;
    }
    if (!uploadFile) {
      setUploadError("Please select an actual .pdf file from your computer.");
      return;
    }
    if (!upRightsConfirmed) {
      setUploadError(
        "Please confirm that this file is authorized college material, original notes, or an openly licensed educational resource."
      );
      return;
    }
    if (!upTitle.trim() || !upSubject.trim()) {
      setUploadError("Please enter both a PDF title and subject name.");
      return;
    }
    setUploading(true);
    setUploadError(null);
    try {
      const created = await onUploadPdf({
        file: uploadFile,
        title: upTitle,
        description: upDescription,
        branch: upBranch,
        subject: upSubject,
        semester: upSemester,
        academicYear: upYear,
        regulation: upRegulation,
        moduleUnit: upModuleUnit,
        courseCategory: upCategory,
        materialType: upMaterialType,
        isAvailable: upPublishImmediately,
        fulfillRequestId,
        onProgress: setUploadProgress,
      });
      setUploadModalOpen(false);
      setActionAlert({
        type: "success",
        text: created.isAvailable
          ? `"${created.title}" uploaded to Firebase Storage and published to students.`
          : `"${created.title}" uploaded as an Unpublished Draft (hidden from students until published).`,
      });
      setActiveTab(created.isAvailable ? "library" : "admin");
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : "Upload failed. Check Firebase Storage configuration and admin security rules."
      );
    } finally {
      setUploading(false);
    }
  };

  const openEditPdfModal = (pdf: CoursePdfResource) => {
    if (!canManageLibrary || !onEditPdf) {
      setActionAlert({
        type: "error",
        text: "Access denied: Only authorized administrators can edit Course PDFs.",
      });
      return;
    }
    setEditPdfError(null);
    setEditProgress(0);
    setEditReplacementFile(null);
    setEditingPdf(pdf);
    setEditTitle(pdf.title);
    setEditDescription(pdf.description || "");
    setEditBranch(pdf.branch || defaultBranch);
    setEditRegulation(pdf.regulation || "R22");
    setEditSubject(pdf.subject || "");
    setEditSemester(pdf.semester || "Semester 4");
    setEditYear(pdf.academicYear || "2nd Year");
    setEditModuleUnit(pdf.moduleUnit || "Module 1 / Unit 1");
    setEditCategory(pdf.courseCategory || "Core Engineering");
    setEditMaterialType(pdf.materialType);
    setEditIsAvailable(pdf.isAvailable);
  };

  const handleEditPdfSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageLibrary || !onEditPdf || !editingPdf) return;
    if (!editTitle.trim() || !editSubject.trim()) {
      setEditPdfError("Please enter both a PDF title and subject name.");
      return;
    }
    setSavingEditPdf(true);
    setEditPdfError(null);
    try {
      const updated = await onEditPdf({
        pdf: editingPdf,
        title: editTitle,
        description: editDescription,
        branch: editBranch,
        subject: editSubject,
        semester: editSemester,
        academicYear: editYear,
        regulation: editRegulation,
        moduleUnit: editModuleUnit,
        courseCategory: editCategory,
        materialType: editMaterialType,
        isAvailable: editIsAvailable,
        replacementFile: editReplacementFile,
        onProgress: setEditProgress,
      });
      setEditingPdf(null);
      setEditReplacementFile(null);
      setActionAlert({
        type: "success",
        text: `Updated "${updated.title}"${editReplacementFile ? " with replacement PDF file" : ""}.`,
      });
    } catch (err) {
      setEditPdfError(
        err instanceof Error ? err.message : "Could not update PDF details."
      );
    } finally {
      setSavingEditPdf(false);
    }
  };

  const openBranchModal = (branchToEdit?: PdfBranchRecord) => {
    if (!canManageLibrary) return;
    setBranchError(null);
    if (branchToEdit) {
      setEditingBranchId(branchToEdit.id);
      setNewBranchName(branchToEdit.name);
      setNewBranchShort(branchToEdit.shortLabel);
      setNewBranchDesc(branchToEdit.description || "");
    } else {
      setEditingBranchId(null);
      setNewBranchName("");
      setNewBranchShort("");
      setNewBranchDesc("");
    }
    setBranchModalOpen(true);
  };

  const handleAddBranchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageLibrary) return;
    if (!newBranchName.trim() || !newBranchShort.trim()) {
      setBranchError("Enter both branch full name and short label.");
      return;
    }
    setAddingBranch(true);
    setBranchError(null);
    try {
      if (editingBranchId && onEditBranch) {
        await onEditBranch(editingBranchId, {
          name: newBranchName.trim(),
          shortLabel: newBranchShort.trim(),
          description: newBranchDesc.trim(),
        });
        setActionAlert({
          type: "success",
          text: `Updated engineering branch "${newBranchName.trim()}".`,
        });
      } else if (onAddBranch) {
        const created = await onAddBranch({
          name: newBranchName,
          shortLabel: newBranchShort,
          description: newBranchDesc,
        });
        setActionAlert({
          type: "success",
          text: `Added engineering branch "${created.name}".`,
        });
      }
      setEditingBranchId(null);
      setNewBranchName("");
      setNewBranchShort("");
      setNewBranchDesc("");
      setBranchModalOpen(false);
    } catch (err) {
      setBranchError(err instanceof Error ? err.message : "Could not save engineering branch.");
    } finally {
      setAddingBranch(false);
    }
  };

  const handleSaveSubjectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageLibrary) return;
    if (!subjName.trim()) {
      setSubjectError("Enter a subject name.");
      return;
    }
    setSavingSubject(true);
    setSubjectError(null);
    try {
      if (editingSubjectId && onEditSubject) {
        await onEditSubject(editingSubjectId, {
          name: subjName.trim(),
          code: subjCode.trim(),
          branch: subjBranch,
          semester: subjSemester,
          regulation: subjRegulation,
        });
        setActionAlert({
          type: "success",
          text: `Updated subject "${subjName.trim()}".`,
        });
      } else if (onAddSubject) {
        const created = await onAddSubject({
          name: subjName.trim(),
          code: subjCode.trim(),
          branch: subjBranch,
          semester: subjSemester,
          regulation: subjRegulation,
        });
        setActionAlert({
          type: "success",
          text: `Added subject "${created.name}" (${created.branch} · ${created.semester}).`,
        });
      }
      setEditingSubjectId(null);
      setSubjName("");
      setSubjCode("");
    } catch (err) {
      setSubjectError(err instanceof Error ? err.message : "Could not save subject.");
    } finally {
      setSavingSubject(false);
    }
  };

  const handleSaveSemesterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageLibrary) return;
    if (!semName.trim()) {
      setSemesterError("Enter a semester name (e.g., Semester 9 or Summer Term).");
      return;
    }
    setSavingSemester(true);
    setSemesterError(null);
    try {
      if (editingSemesterId && onEditSemester) {
        await onEditSemester(editingSemesterId, {
          name: semName.trim(),
          academicYear: semAcademicYear,
          order: Math.max(1, Number(semOrder) || 1),
        });
        setActionAlert({
          type: "success",
          text: `Updated semester "${semName.trim()}".`,
        });
      } else if (onAddSemester) {
        const created = await onAddSemester({
          name: semName.trim(),
          academicYear: semAcademicYear,
          order: Math.max(1, Number(semOrder) || 9),
        });
        setActionAlert({
          type: "success",
          text: `Added semester "${created.name}".`,
        });
      }
      setEditingSemesterId(null);
      setSemName("");
      setSemOrder((prev) => prev + 1);
    } catch (err) {
      setSemesterError(err instanceof Error ? err.message : "Could not save semester.");
    } finally {
      setSavingSemester(false);
    }
  };

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqCourseName.trim() || !reqSubjectName.trim()) {
      setReqError("Please enter both Course Name and Subject Name.");
      return;
    }
    setReqSubmitting(true);
    setReqError(null);
    setActionAlert(null);
    try {
      await onSubmitPdfRequest({
        branch: reqBranch,
        regulation: reqRegulation,
        academicYear: reqAcademicYear,
        courseName: reqCourseName,
        subjectName: reqSubjectName,
        semester: reqSemester,
        moduleUnit: reqModuleUnit,
        materialType: reqMaterialType,
        description: reqDescription,
      });
      setReqCourseName("");
      setReqSubjectName("");
      setReqDescription("");
      setActionAlert({
        type: "success",
        text: "Your Course PDF request has been submitted under your account. You will be notified when it is published.",
      });
      setRequestModalOpen(false);
      setActiveTab("requests");
    } catch (err) {
      setReqError(err instanceof Error ? err.message : "Failed to submit PDF request.");
    } finally {
      setReqSubmitting(false);
    }
  };

  const handleFulfillWithExistingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fulfillModalReq || !onUpdatePdfRequestStatus) return;
    const chosenPdf = publishedAccessiblePdfs.find((p) => p.id === selectedFulfillPdfId);
    if (!chosenPdf) return;
    try {
      await onUpdatePdfRequestStatus(fulfillModalReq.id, "Available", {
        adminNote: adminStatusNote,
        fulfillWithPdf: chosenPdf,
      });
      setFulfillModalReq(null);
      setSelectedFulfillPdfId("");
      setAdminStatusNote("");
      setActionAlert({
        type: "success",
        text: `Marked "${fulfillModalReq.subjectName}" Available and notified the requesting student.`,
      });
    } catch (err) {
      setActionAlert({
        type: "error",
        text: err instanceof Error ? err.message : "Could not fulfill request.",
      });
    }
  };

  const resetFilters = () => {
    onClearInitialSearch?.();
    setFilters({
      search: "",
      branch: "All",
      regulation: "All",
      academicYear: "All",
      semester: "All",
      subject: "All",
      moduleUnit: "All",
      materialType: "All",
      courseCategory: "All",
    });
  };

  const renderPdfCard = (pdf: CoursePdfResource, showAdminControls: boolean) => {
    const isSaved = savedMaterialIds.includes(pdf.id);
    const accessible = isPdfDocumentAccessible(pdf);
    const sizeLabel = formatBytes(pdf.sizeBytes);

    return (
      <article
        key={pdf.id}
        className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4"
      >
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EAF3FF] dark:bg-blue-950/60 text-[#155EEF] dark:text-sky-300 border border-blue-200/70 dark:border-blue-800">
                <FileText className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <h3 className="font-display text-base font-bold text-[#101B3C] dark:text-white leading-snug">
                  {pdf.title}
                </h3>
                <p className="text-xs font-medium text-[#64748B] dark:text-slate-400 mt-0.5">
                  {pdf.subject} · {pdf.semester}
                  {pdf.moduleUnit ? ` · ${pdf.moduleUnit}` : ""}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onToggleSaveMaterial(pdf.id)}
              aria-label={isSaved ? "Remove from My Saved Materials" : "Save to My Materials"}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold shrink-0 cursor-pointer transition-colors ${
                isSaved
                  ? "border-[#155EEF] bg-[#EAF3FF] text-[#155EEF] dark:bg-blue-950 dark:text-sky-300"
                  : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-[#F5F8FF]"
              }`}
            >
              {isSaved ? (
                <BookmarkCheck className="w-3.5 h-3.5" />
              ) : (
                <Bookmark className="w-3.5 h-3.5" />
              )}
              <span>{isSaved ? "Saved" : "Save to My Materials"}</span>
            </button>
          </div>

          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {pdf.description || `${pdf.materialType} for ${pdf.subject}.`}
          </p>

          {/* Actual Availability + Branch / Category / Regulation Metadata */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {accessible ? (
              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Available</span>
              </span>
            ) : !pdf.isAvailable ? (
              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-2.5 py-0.5 font-semibold text-amber-800 dark:text-amber-300">
                <EyeOff className="w-3.5 h-3.5" />
                <span>Unpublished Draft</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-2.5 py-0.5 font-semibold text-rose-700 dark:text-rose-300">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>File Unavailable</span>
              </span>
            )}

            <span className="rounded-lg bg-[#EAF3FF] dark:bg-blue-950/60 border border-blue-200/70 dark:border-blue-800 px-2.5 py-0.5 font-semibold text-[#155EEF] dark:text-sky-300">
              {pdf.materialType}
            </span>
            <span className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 font-medium text-[#101B3C] dark:text-slate-200">
              {pdf.branch}
            </span>
            {pdf.regulation && (
              <span className="rounded-lg bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/70 dark:border-indigo-800 px-2 py-0.5 font-semibold text-indigo-700 dark:text-indigo-300">
                {pdf.regulation}
              </span>
            )}
            {pdf.academicYear && (
              <span className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-slate-600 dark:text-slate-300">
                {pdf.academicYear}
              </span>
            )}
          </div>

          <div className="text-[11px] text-[#64748B] dark:text-slate-400 flex flex-wrap items-center justify-between gap-2 pt-1">
            <span>
              Uploaded {formatDate(pdf.createdAtMs)}
              {sizeLabel ? ` · ${sizeLabel}` : ""}
            </span>
            <span>Published by {pdf.uploaderName}</span>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openPreviewModal(pdf)}
            disabled={!accessible}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#155EEF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1049C7] disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview PDF</span>
          </button>

          <button
            type="button"
            onClick={() => void handleRealDownload(pdf)}
            disabled={!accessible || downloadingId === pdf.id}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-[#101B3C] dark:text-slate-100 hover:bg-[#EAF3FF] hover:text-[#155EEF] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {downloadingId === pdf.id ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span>Download PDF</span>
          </button>

          {showAdminControls && canManageLibrary && (
            <div className="ml-auto flex flex-wrap items-center gap-1.5">
              {onEditPdf && (
                <button
                  type="button"
                  onClick={() => openEditPdfModal(pdf)}
                  aria-label={`Edit ${pdf.title}`}
                  className="inline-flex items-center gap-1 rounded-xl border border-blue-200 bg-[#EAF3FF] px-3 py-2 text-xs font-semibold text-[#155EEF] hover:bg-blue-100 cursor-pointer transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
              )}
              {onTogglePublishPdf && (
                <button
                  type="button"
                  onClick={() => void onTogglePublishPdf(pdf, !pdf.isAvailable)}
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                    pdf.isAvailable
                      ? "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                      : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                  }`}
                >
                  {pdf.isAvailable ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Unpublish</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Publish</span>
                    </>
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => void onDeletePdf(pdf)}
                aria-label={`Delete ${pdf.title}`}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 hover:border-rose-200 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="rounded-2xl border border-[#D4E4FF] dark:border-blue-900/60 bg-gradient-to-r from-[#EAF3FF] via-[#F4F8FF] to-white dark:from-[#071F50] dark:via-[#09265E] dark:to-slate-900 p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/90 dark:bg-white/10 border border-blue-200/80 dark:border-white/15 px-3 py-1 text-xs font-semibold text-[#155EEF] dark:text-sky-300">
                <FileText className="w-3.5 h-3.5" />
                <span>Engineering Course PDF Library · Firebase Storage</span>
              </span>
              {canManageLibrary ? (
                <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Authorized Admin</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-lg bg-white/80 dark:bg-white/10 border border-slate-200 dark:border-white/15 px-2.5 py-1 text-xs font-medium text-[#64748B] dark:text-blue-100">
                  <BookOpen className="w-3.5 h-3.5 text-[#155EEF] dark:text-sky-300" />
                  <span>Student Open Access · All Branches</span>
                </span>
              )}
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#101B3C] dark:text-white tracking-tight">
              Engineering Course PDF Library
            </h1>
            <p className="text-sm text-[#64748B] dark:text-blue-100/85 max-w-2xl leading-relaxed">
              Browse authorized, published study notes, module-wise PDFs, previous question papers,
              2-mark &amp; 10-mark Q&amp;As, lab manuals, and syllabus documents across all{" "}
              {allBranches.length} engineering branches—available to every student regardless of
              registered branch.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {canManageLibrary && (
              <button
                type="button"
                onClick={() => openUploadModal()}
                className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-white dark:bg-white/10 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#155EEF] dark:text-white hover:bg-[#EAF3FF] transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>Admin Upload PDF</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setReqError(null);
                setRequestModalOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#155EEF] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#1049C7] shadow-xs transition-colors cursor-pointer"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>Request Course PDF</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-5 pt-4 border-t border-blue-200/60 dark:border-white/10 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("library")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === "library"
                ? "bg-[#155EEF] text-white shadow-xs"
                : "bg-white/90 dark:bg-white/10 text-[#101B3C] dark:text-slate-100 border border-slate-200/80 dark:border-white/10 hover:bg-[#EAF3FF]"
            }`}
          >
            <FolderOpen className="w-4 h-4" />
            <span>All Published PDFs ({publishedAccessiblePdfs.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("saved")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === "saved"
                ? "bg-[#155EEF] text-white shadow-xs"
                : "bg-white/90 dark:bg-white/10 text-[#101B3C] dark:text-slate-100 border border-slate-200/80 dark:border-white/10 hover:bg-[#EAF3FF]"
            }`}
          >
            <BookmarkCheck className="w-4 h-4" />
            <span>My Saved Materials ({allSavedPdfs.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("requests")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === "requests"
                ? "bg-[#155EEF] text-white shadow-xs"
                : "bg-white/90 dark:bg-white/10 text-[#101B3C] dark:text-slate-100 border border-slate-200/80 dark:border-white/10 hover:bg-[#EAF3FF]"
            }`}
          >
            <Send className="w-4 h-4" />
            <span>
              {canManageLibrary
                ? `Student PDF Requests (${pdfRequests.length})`
                : `My PDF Requests (${myRequests.length})`}
            </span>
          </button>

          {canManageLibrary && (
            <button
              type="button"
              onClick={() => setActiveTab("admin")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                activeTab === "admin"
                  ? "bg-[#071F50] text-white shadow-xs"
                  : "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100"
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Admin Studio ({coursePdfs.length})</span>
            </button>
          )}
        </div>
      </section>

      {actionAlert && (
        <div
          role={actionAlert.type === "error" ? "alert" : "status"}
          className={`rounded-xl border px-4 py-3 text-xs sm:text-sm flex items-center justify-between gap-3 ${
            actionAlert.type === "error"
              ? "border-rose-200 bg-rose-50 text-rose-900"
              : "border-emerald-200 bg-emerald-50 text-emerald-900"
          }`}
        >
          <div className="flex items-center gap-2">
            {actionAlert.type === "error" ? (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
            <span>{actionAlert.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionAlert(null)}
            aria-label="Dismiss notification"
            className="text-xs font-semibold underline cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* TAB 1 & TAB 2: Browse Library & My Saved Materials */}
      {(activeTab === "library" || activeTab === "saved") && (
        <>
          {/* Branch Selection Cards (All 11+ Engineering Branches) */}
          <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base sm:text-lg font-bold text-[#101B3C] dark:text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#155EEF]" />
                  <span>Select Engineering Branch</span>
                </h2>
                <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                  Students can explore published materials from any engineering branch—no restriction
                  to your registered branch.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, branch: "All", subject: "All", moduleUnit: "All" }))}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    filters.branch === "All"
                      ? "bg-[#155EEF] text-white"
                      : "bg-[#F5F8FF] text-[#101B3C] border border-slate-200 hover:bg-[#EAF3FF]"
                  }`}
                >
                  All Branches ({publishedAccessiblePdfs.length})
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setFilters((prev) => ({
                      ...prev,
                      branch: defaultBranch,
                      subject: "All",
                      moduleUnit: "All",
                    }))
                  }
                  className="rounded-xl border border-blue-200 bg-[#EAF3FF] px-3 py-1.5 text-xs font-semibold text-[#155EEF] hover:bg-blue-100 transition-colors cursor-pointer"
                >
                  Jump to My Branch
                </button>
                {canManageLibrary && onAddBranch && (
                  <button
                    type="button"
                    onClick={() => openBranchModal()}
                    className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Branch</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {allBranches.map((branch) => {
                const Icon = BRANCH_ICON_MAP[branch.id] || BookOpen;
                const active = filters.branch.toLowerCase() === branch.name.toLowerCase();
                const count = branchCounts[branch.name.toLowerCase()] || 0;
                return (
                  <div
                    key={branch.id}
                    className={`relative rounded-xl border p-3.5 transition-all ${
                      active
                        ? "border-[#155EEF] ring-2 ring-[#155EEF]/20 bg-[#EAF3FF] dark:bg-blue-950/60 shadow-sm"
                        : `${branch.cardBg} hover:shadow-sm`
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setFilters((prev) => ({
                          ...prev,
                          branch: active ? "All" : branch.name,
                          subject: "All",
                          moduleUnit: "All",
                        }))
                      }
                      className="w-full text-left cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg shrink-0 ${branch.iconBg}`}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        <span className="rounded-md bg-white/90 dark:bg-slate-900/80 px-2 py-0.5 text-[11px] font-bold text-[#101B3C] dark:text-slate-100 tabular-nums">
                          {count} {count === 1 ? "PDF" : "PDFs"}
                        </span>
                      </div>
                      <p className={`text-xs font-bold mt-2.5 ${branch.badgeText}`}>
                        {branch.shortLabel}
                      </p>
                      <p className="text-xs font-semibold text-[#101B3C] dark:text-white line-clamp-2 mt-0.5 leading-snug">
                        {branch.name}
                      </p>
                    </button>
                    {branch.isCustom && branch.customDocId && canManageLibrary && onDeleteBranch && (
                      <button
                        type="button"
                        onClick={() => void onDeleteBranch(branch.customDocId!)}
                        aria-label={`Remove branch ${branch.name}`}
                        className="absolute bottom-2 right-2 p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-white/80 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Academic Filters: Search, Regulation, Year, Semester, Subject, Module/Unit, Category */}
          <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                <Filter className="w-3.5 h-3.5 text-[#155EEF]" />
                <span>Academic Filters &amp; Search</span>
              </div>
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-semibold text-[#155EEF] hover:text-[#1049C7] cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="sm:col-span-2 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={filters.search}
                  onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
                  placeholder="Search PDF title, subject, module/unit, regulation..."
                  aria-label="Search course PDFs by subject, title, or module"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F8FF] dark:bg-slate-800 pl-9 pr-3 py-2 text-xs sm:text-sm text-[#101B3C] dark:text-white focus:bg-white focus:border-[#155EEF]"
                />
              </div>

              <select
                aria-label="Filter by Engineering Branch"
                value={filters.branch}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    branch: e.target.value,
                    subject: "All",
                    moduleUnit: "All",
                  }))
                }
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F8FF] dark:bg-slate-800 px-3 py-2 text-xs sm:text-sm text-[#101B3C] dark:text-white focus:bg-white focus:border-[#155EEF]"
              >
                <option value="All">All Engineering Branches</option>
                {allBranchNames.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by Regulation"
                value={filters.regulation}
                onChange={(e) => setFilters((prev) => ({ ...prev, regulation: e.target.value }))}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F8FF] dark:bg-slate-800 px-3 py-2 text-xs sm:text-sm text-[#101B3C] dark:text-white focus:bg-white focus:border-[#155EEF]"
              >
                <option value="All">All Regulations</option>
                {availableRegulations.map((reg) => (
                  <option key={reg} value={reg}>
                    {reg}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by Academic Year"
                value={filters.academicYear}
                onChange={(e) => setFilters((prev) => ({ ...prev, academicYear: e.target.value }))}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F8FF] dark:bg-slate-800 px-3 py-2 text-xs sm:text-sm text-[#101B3C] dark:text-white focus:bg-white focus:border-[#155EEF]"
              >
                <option value="All">All Academic Years</option>
                {ACADEMIC_YEAR_OPTIONS.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by Semester"
                value={filters.semester}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    semester: e.target.value,
                    subject: "All",
                  }))
                }
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F8FF] dark:bg-slate-800 px-3 py-2 text-xs sm:text-sm text-[#101B3C] dark:text-white focus:bg-white focus:border-[#155EEF]"
              >
                <option value="All">All Semesters ({allSemesterNames.length})</option>
                {allSemesterNames.map((sem) => (
                  <option key={sem} value={sem}>
                    {sem}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by Subject"
                value={filters.subject}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    subject: e.target.value,
                    moduleUnit: "All",
                  }))
                }
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F8FF] dark:bg-slate-800 px-3 py-2 text-xs sm:text-sm text-[#101B3C] dark:text-white focus:bg-white focus:border-[#155EEF]"
              >
                <option value="All">
                  {availableSubjects.length > 0 ? "All Subjects" : "Subjects (None uploaded yet)"}
                </option>
                {availableSubjects.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by Module or Unit"
                value={filters.moduleUnit}
                onChange={(e) => setFilters((prev) => ({ ...prev, moduleUnit: e.target.value }))}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F8FF] dark:bg-slate-800 px-3 py-2 text-xs sm:text-sm text-[#101B3C] dark:text-white focus:bg-white focus:border-[#155EEF]"
              >
                <option value="All">
                  {availableModules.length > 0 ? "All Modules / Units" : "Modules / Units"}
                </option>
                {availableModules.map((mod) => (
                  <option key={mod} value={mod}>
                    {mod}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <select
                aria-label="Filter by Material Category"
                value={filters.materialType}
                onChange={(e) => setFilters((prev) => ({ ...prev, materialType: e.target.value }))}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F8FF] dark:bg-slate-800 px-3 py-2 text-xs sm:text-sm text-[#101B3C] dark:text-white focus:bg-white focus:border-[#155EEF]"
              >
                <option value="All">All 15 Material Categories</option>
                {PDF_MATERIAL_CATEGORIES.map((mt) => (
                  <option key={mt} value={mt}>
                    {mt}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by Course Domain Category"
                value={filters.courseCategory}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, courseCategory: e.target.value }))
                }
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F8FF] dark:bg-slate-800 px-3 py-2 text-xs sm:text-sm text-[#101B3C] dark:text-white focus:bg-white focus:border-[#155EEF]"
              >
                <option value="All">All Subject Domains</option>
                {COURSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Organized Material Category Quick Pills */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, materialType: "All" }))}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  filters.materialType === "All"
                    ? "bg-[#155EEF] text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-[#EAF3FF]"
                }`}
              >
                All Categories
              </button>
              {PDF_MATERIAL_CATEGORIES.map((cat) => {
                const active = filters.materialType === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() =>
                      setFilters((prev) => ({ ...prev, materialType: active ? "All" : cat }))
                    }
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? "bg-[#155EEF] text-white"
                        : "bg-[#F5F8FF] dark:bg-slate-800 text-[#101B3C] dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 hover:bg-[#EAF3FF] hover:text-[#155EEF]"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Published PDF Grid or Honest Empty State */}
          {displayedPdfs.length === 0 ? (
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center shadow-xs space-y-4">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF3FF] text-[#155EEF] mx-auto">
                <FileText className="w-6 h-6" />
              </div>
              <div className="max-w-lg mx-auto space-y-1.5">
                <h2 className="font-display text-lg font-bold text-[#101B3C] dark:text-white">
                  {activeTab === "saved"
                    ? "No Saved PDF Materials Yet"
                    : publishedAccessiblePdfs.length === 0
                    ? "No Published Course PDFs Available Yet"
                    : "No Matching Published PDFs Found"}
                </h2>
                <p className="text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
                  {activeTab === "saved"
                    ? "Click \"Save to My Materials\" on any published PDF to keep it in your personal study library across logins and refreshes."
                    : "CareerCompass AI only displays real, authorized PDFs uploaded and published by administrators to Firebase Storage—no placeholder or fake download links are ever shown."}
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-3 pt-1">
                {canManageLibrary && (
                  <button
                    type="button"
                    onClick={() => openUploadModal()}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#155EEF] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1049C7] cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Upload &amp; Publish PDF</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setReqBranch(filters.branch !== "All" ? filters.branch : defaultBranch);
                    setReqSemester(filters.semester !== "All" ? filters.semester : "Semester 4");
                    setRequestModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-[#EAF3FF] px-4 py-2.5 text-sm font-semibold text-[#155EEF] hover:bg-blue-100 cursor-pointer"
                >
                  <FilePlus2 className="w-4 h-4" />
                  <span>Request Missing Course PDF</span>
                </button>
                {publishedAccessiblePdfs.length > 0 && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <span>Show All Branches</span>
                  </button>
                )}
              </div>
            </section>
          ) : (
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {displayedPdfs.map((pdf) => renderPdfCard(pdf, false))}
            </section>
          )}
        </>
      )}

      {/* TAB 3: Student PDF Requests (and Admin Fulfillment View) */}
      {activeTab === "requests" && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#101B3C] dark:text-white">
                {canManageLibrary ? "Student Course PDF Requests Queue" : "My Course PDF Requests"}
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400 mt-0.5">
                {canManageLibrary
                  ? "Review student requests, mark Under Review, upload/link published PDFs, and notify students automatically."
                  : "Track your submitted requests from Requested to Available. You receive a notification as soon as an administrator publishes the PDF."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setReqError(null);
                setRequestModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#155EEF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1049C7] cursor-pointer shrink-0"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>New PDF Request</span>
            </button>
          </div>

          {(canManageLibrary ? pdfRequests : myRequests).length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 bg-[#F5F8FF] dark:bg-slate-800/50 p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-[#101B3C] dark:text-white">
                No PDF requests submitted yet
              </p>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Need notes, previous question papers, 2-mark/10-mark answers, or lab manuals for a
                subject? Submit a request and an administrator will publish it.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {(canManageLibrary ? pdfRequests : myRequests).map((req) => {
                const statusBadge =
                  req.status === "Available"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : req.status === "Under Review"
                    ? "bg-amber-50 text-amber-800 border-amber-200"
                    : "bg-[#EAF3FF] text-[#155EEF] border-blue-200";
                const fulfilledPdf = req.fulfilledPdfId
                  ? publishedAccessiblePdfs.find((p) => p.id === req.fulfilledPdfId)
                  : undefined;

                return (
                  <div
                    key={req.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F5F8FF]/60 dark:bg-slate-800/40 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${statusBadge}`}
                        >
                          {req.status === "Available" ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : (
                            <Clock className="w-3 h-3" />
                          )}
                          <span>{req.status}</span>
                        </span>
                        <span className="text-sm font-bold text-[#101B3C] dark:text-white">
                          {req.subjectName} — {req.courseName}
                        </span>
                        {canManageLibrary && req.studentName && (
                          <span className="rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                            Requested by {req.studentName}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-700 dark:text-slate-300">
                        {req.branch} · {req.semester}
                        {req.regulation ? ` · ${req.regulation}` : ""}
                        {req.moduleUnit ? ` · ${req.moduleUnit}` : ""} · {req.materialType}
                      </p>
                      {req.description && (
                        <p className="text-xs text-[#64748B] dark:text-slate-400">
                          {req.description}
                        </p>
                      )}
                      {req.adminNote && (
                        <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                          Admin Note: {req.adminNote}
                        </p>
                      )}
                      <p className="text-[11px] text-slate-400">
                        Submitted {formatDate(req.createdAtMs)}
                        {req.fulfilledPdfTitle ? ` · Fulfilled with: ${req.fulfilledPdfTitle}` : ""}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {canManageLibrary && req.status === "Requested" && onUpdatePdfRequestStatus && (
                        <button
                          type="button"
                          onClick={() => void onUpdatePdfRequestStatus(req.id, "Under Review")}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 cursor-pointer"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>Mark Under Review</span>
                        </button>
                      )}

                      {canManageLibrary && req.status !== "Available" && (
                        <>
                          <button
                            type="button"
                            onClick={() => openUploadModal(req)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#155EEF] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1049C7] cursor-pointer"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>Upload &amp; Fulfill</span>
                          </button>
                          {publishedAccessiblePdfs.length > 0 && onUpdatePdfRequestStatus && (
                            <button
                              type="button"
                              onClick={() => {
                                setFulfillModalReq(req);
                                setSelectedFulfillPdfId(publishedAccessiblePdfs[0]?.id || "");
                                setAdminStatusNote("");
                              }}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Link Existing PDF</span>
                            </button>
                          )}
                        </>
                      )}

                      {req.status === "Available" && fulfilledPdf && (
                        <>
                          <button
                            type="button"
                            onClick={() => openPreviewModal(fulfilledPdf)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Preview Published PDF</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleRealDownload(fulfilledPdf)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download</span>
                          </button>
                        </>
                      )}

                      {req.status === "Available" && !fulfilledPdf && (
                        <span className="text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                          Linked PDF unpublished or removed
                        </span>
                      )}

                      {(req.uid === currentUid || canManageLibrary) && (
                        <button
                          type="button"
                          onClick={() => void onDeletePdfRequest(req.id)}
                          aria-label={`Delete request for ${req.subjectName}`}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-500 hover:text-rose-600 hover:border-rose-200 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: Admin Studio (Authorized Administrators Only) */}
      {activeTab === "admin" && (
        <section className="space-y-6">
          {!canManageLibrary ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center space-y-2">
              <Lock className="w-8 h-8 text-rose-600 mx-auto" />
              <h2 className="font-display text-lg font-bold text-rose-900">
                Administrator Access Required
              </h2>
              <p className="text-sm text-rose-800 max-w-md mx-auto">
                Course PDF uploading, editing, publishing, and catalog management are restricted to
                the designated administrator account via verified Firebase Authentication and
                Firestore/Storage security rules.
              </p>
            </div>
          ) : (
            <>
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                        <ShieldCheck className="w-3 h-3" />
                        <span>Verified Administrator Session</span>
                      </span>
                    </div>
                    <h2 className="font-display text-lg font-bold text-[#101B3C] dark:text-white">
                      Administrator PDF Upload &amp; Catalog Studio
                    </h2>
                    <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400 mt-0.5">
                      Upload, edit, publish/unpublish, and delete official Course PDFs, and manage
                      branches, subjects, semesters, and student requests.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {onAddBranch && (
                      <button
                        type="button"
                        onClick={() => openBranchModal()}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F5F8FF] px-3.5 py-2 text-xs font-semibold text-[#101B3C] hover:bg-[#EAF3FF] cursor-pointer"
                      >
                        <Plus className="w-4 h-4 text-[#155EEF]" />
                        <span>Add Branch</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openUploadModal()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#155EEF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1049C7] cursor-pointer"
                    >
                      <Upload className="w-4 h-4" />
                      <span>Upload New PDF</span>
                    </button>
                  </div>
                </div>

                {/* Admin Studio Sub-Sections */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAdminSection("pdfs")}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                      adminSection === "pdfs"
                        ? "bg-[#071F50] text-white"
                        : "bg-[#F5F8FF] dark:bg-slate-800 text-[#101B3C] dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-[#EAF3FF]"
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>PDF Library ({coursePdfs.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdminSection("branches")}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                      adminSection === "branches"
                        ? "bg-[#071F50] text-white"
                        : "bg-[#F5F8FF] dark:bg-slate-800 text-[#101B3C] dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-[#EAF3FF]"
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Branches ({allBranches.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdminSection("subjects")}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                      adminSection === "subjects"
                        ? "bg-[#071F50] text-white"
                        : "bg-[#F5F8FF] dark:bg-slate-800 text-[#101B3C] dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-[#EAF3FF]"
                    }`}
                  >
                    <BookMarked className="w-3.5 h-3.5" />
                    <span>Subjects ({managedSubjects.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdminSection("semesters")}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                      adminSection === "semesters"
                        ? "bg-[#071F50] text-white"
                        : "bg-[#F5F8FF] dark:bg-slate-800 text-[#101B3C] dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-[#EAF3FF]"
                    }`}
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Semesters ({allSemesterNames.length})</span>
                  </button>
                </div>
              </div>

              {/* Admin Section 1: Manage PDFs */}
              {adminSection === "pdfs" &&
                (coursePdfs.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center space-y-3">
                    <Upload className="w-8 h-8 text-[#155EEF] mx-auto" />
                    <h3 className="font-display text-base font-bold text-[#101B3C] dark:text-white">
                      No PDFs Uploaded Yet
                    </h3>
                    <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400 max-w-md mx-auto">
                      Upload your first verified study PDF to Firebase Storage to make it
                      searchable, previewable, and downloadable for all engineering students.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {coursePdfs.map((pdf) => renderPdfCard(pdf, true))}
                  </div>
                ))}

              {/* Admin Section 2: Manage Branches */}
              {adminSection === "branches" && (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-display text-base font-bold text-[#101B3C] dark:text-white">
                        Manage Engineering Branches
                      </h3>
                      <p className="text-xs text-[#64748B] dark:text-slate-400">
                        11 core engineering branches are built in. Add, edit, or delete custom
                        engineering branches below.
                      </p>
                    </div>
                    {onAddBranch && (
                      <button
                        type="button"
                        onClick={() => openBranchModal()}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#155EEF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1049C7] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add New Branch</span>
                      </button>
                    )}
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                      Custom Admin-Added Branches ({customBranches.length})
                    </p>
                    {customBranches.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 bg-[#F5F8FF] dark:bg-slate-800/50 p-5 text-xs text-[#64748B]">
                        No custom branches added yet. Click &quot;Add New Branch&quot; to extend
                        beyond the 11 core engineering branches.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {customBranches.map((cb) => (
                          <div
                            key={cb.id}
                            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F8FF]/70 dark:bg-slate-800/60 p-4 flex items-start justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <span className="inline-block rounded-md bg-[#EAF3FF] px-2 py-0.5 text-[11px] font-bold text-[#155EEF]">
                                {cb.shortLabel}
                              </span>
                              <h4 className="text-sm font-bold text-[#101B3C] dark:text-white mt-1">
                                {cb.name}
                              </h4>
                              {cb.description && (
                                <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                                  {cb.description}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              {onEditBranch && (
                                <button
                                  type="button"
                                  onClick={() => openBranchModal(cb)}
                                  aria-label={`Edit branch ${cb.name}`}
                                  className="p-1.5 rounded-lg border border-blue-200 bg-white text-[#155EEF] hover:bg-[#EAF3FF] cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {onDeleteBranch && (
                                <button
                                  type="button"
                                  onClick={() => void onDeleteBranch(cb.id)}
                                  aria-label={`Delete branch ${cb.name}`}
                                  className="p-1.5 rounded-lg border border-slate-200 bg-white text-rose-600 hover:bg-rose-50 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                      Core Engineering Branches ({CORE_PDF_BRANCHES.length})
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {CORE_PDF_BRANCHES.map((b) => (
                        <div
                          key={b.id}
                          className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 px-3 py-2 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#101B3C] dark:text-white truncate">
                              {b.name}
                            </p>
                            <p className="text-[11px] text-[#64748B]">{b.shortLabel}</p>
                          </div>
                          <span className="text-[11px] font-semibold text-[#155EEF] tabular-nums shrink-0">
                            {branchCounts[b.name.toLowerCase()] || 0} PDFs
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Admin Section 3: Manage Subjects */}
              {adminSection === "subjects" && (
                <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
                  <form
                    onSubmit={handleSaveSubjectSubmit}
                    className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-3.5 h-fit"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-base font-bold text-[#101B3C] dark:text-white">
                        {editingSubjectId ? "Edit Subject" : "Add Subject to Catalog"}
                      </h3>
                      {editingSubjectId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSubjectId(null);
                            setSubjName("");
                            setSubjCode("");
                          }}
                          className="text-xs font-semibold text-[#155EEF] cursor-pointer"
                        >
                          Cancel Edit
                        </button>
                      )}
                    </div>
                    {subjectError && (
                      <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                        {subjectError}
                      </div>
                    )}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Engineering Branch
                      </label>
                      <select
                        value={subjBranch}
                        onChange={(e) => setSubjBranch(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F8FF] dark:bg-slate-800 px-3 py-2 text-xs text-[#101B3C] dark:text-white"
                      >
                        {allBranchNames.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Semester
                        </label>
                        <select
                          value={subjSemester}
                          onChange={(e) => setSubjSemester(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F8FF] dark:bg-slate-800 px-2.5 py-2 text-xs text-[#101B3C] dark:text-white"
                        >
                          {allSemesterNames.map((sem) => (
                            <option key={sem} value={sem}>
                              {sem}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Regulation
                        </label>
                        <select
                          value={subjRegulation}
                          onChange={(e) => setSubjRegulation(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F8FF] dark:bg-slate-800 px-2.5 py-2 text-xs text-[#101B3C] dark:text-white"
                        >
                          {REGULATION_OPTIONS.map((reg) => (
                            <option key={reg} value={reg}>
                              {reg}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Subject Name
                      </label>
                      <input
                        type="text"
                        required
                        value={subjName}
                        onChange={(e) => setSubjName(e.target.value)}
                        placeholder="e.g., Operating Systems"
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F8FF] dark:bg-slate-800 px-3 py-2 text-xs sm:text-sm text-[#101B3C] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Subject Code (Optional)
                      </label>
                      <input
                        type="text"
                        value={subjCode}
                        onChange={(e) => setSubjCode(e.target.value)}
                        placeholder="e.g., CS402PC"
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F8FF] dark:bg-slate-800 px-3 py-2 text-xs sm:text-sm text-[#101B3C] dark:text-white"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={savingSubject || (!onAddSubject && !onEditSubject)}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#155EEF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1049C7] disabled:opacity-60 cursor-pointer"
                    >
                      {savingSubject && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>{editingSubjectId ? "Update Subject" : "Add Subject"}</span>
                    </button>
                  </form>

                  <div className="lg:col-span-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-base font-bold text-[#101B3C] dark:text-white">
                        Managed Subjects ({managedSubjects.length})
                      </h3>
                      <select
                        aria-label="Filter managed subjects by branch"
                        value={subjectFilterBranch}
                        onChange={(e) => setSubjectFilterBranch(e.target.value)}
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F8FF] dark:bg-slate-800 px-3 py-1.5 text-xs text-[#101B3C] dark:text-white"
                      >
                        <option value="All">All Branches</option>
                        {allBranchNames.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                    </div>

                    {managedSubjects.filter(
                      (s) => subjectFilterBranch === "All" || s.branch === subjectFilterBranch
                    ).length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 bg-[#F5F8FF] dark:bg-slate-800/50 p-6 text-center text-xs text-[#64748B]">
                        No managed subjects added for this branch yet. Added subjects automatically
                        appear in student filter dropdowns and upload forms.
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                        {managedSubjects
                          .filter(
                            (s) => subjectFilterBranch === "All" || s.branch === subjectFilterBranch
                          )
                          .map((subj) => (
                            <div
                              key={subj.id}
                              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F8FF]/70 dark:bg-slate-800/50 p-3 flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-xs sm:text-sm font-bold text-[#101B3C] dark:text-white">
                                    {subj.name}
                                  </span>
                                  {subj.code && (
                                    <span className="rounded bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 px-1.5 py-0.5 text-[10px] font-semibold text-[#155EEF] dark:text-sky-300">
                                      {subj.code}
                                    </span>
                                  )}
                                  {subj.regulation && (
                                    <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                                      {subj.regulation}
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-0.5">
                                  {subj.branch} · {subj.semester}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                {onEditSubject && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingSubjectId(subj.id);
                                      setSubjName(subj.name);
                                      setSubjCode(subj.code || "");
                                      setSubjBranch(subj.branch);
                                      setSubjSemester(subj.semester);
                                      setSubjRegulation(subj.regulation || "R22");
                                    }}
                                    aria-label={`Edit subject ${subj.name}`}
                                    className="p-1.5 rounded-lg border border-blue-200 bg-white text-[#155EEF] hover:bg-[#EAF3FF] cursor-pointer"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                {onDeleteSubject && (
                                  <button
                                    type="button"
                                    onClick={() => void onDeleteSubject(subj.id)}
                                    aria-label={`Delete subject ${subj.name}`}
                                    className="p-1.5 rounded-lg border border-slate-200 bg-white text-rose-600 hover:bg-rose-50 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Admin Section 4: Manage Semesters */}
              {adminSection === "semesters" && (
                <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
                  <form
                    onSubmit={handleSaveSemesterSubmit}
                    className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-3.5 h-fit"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-base font-bold text-[#101B3C] dark:text-white">
                        {editingSemesterId ? "Edit Semester" : "Add Custom Semester"}
                      </h3>
                      {editingSemesterId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSemesterId(null);
                            setSemName("");
                          }}
                          className="text-xs font-semibold text-[#155EEF] cursor-pointer"
                        >
                          Cancel Edit
                        </button>
                      )}
                    </div>
                    {semesterError && (
                      <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                        {semesterError}
                      </div>
                    )}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Semester Label
                      </label>
                      <input
                        type="text"
                        required
                        value={semName}
                        onChange={(e) => setSemName(e.target.value)}
                        placeholder="e.g., Semester 9 / Summer Term"
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F8FF] dark:bg-slate-800 px-3 py-2 text-xs sm:text-sm text-[#101B3C] dark:text-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Academic Year
                        </label>
                        <select
                          value={semAcademicYear}
                          onChange={(e) => setSemAcademicYear(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F8FF] dark:bg-slate-800 px-2.5 py-2 text-xs text-[#101B3C] dark:text-white"
                        >
                          {ACADEMIC_YEAR_OPTIONS.map((yr) => (
                            <option key={yr} value={yr}>
                              {yr}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Sort Order
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={semOrder}
                          onChange={(e) => setSemOrder(Number(e.target.value))}
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F8FF] dark:bg-slate-800 px-2.5 py-2 text-xs text-[#101B3C] dark:text-white"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={savingSemester || (!onAddSemester && !onEditSemester)}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#155EEF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1049C7] disabled:opacity-60 cursor-pointer"
                    >
                      {savingSemester && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>{editingSemesterId ? "Update Semester" : "Add Semester"}</span>
                    </button>
                  </form>

                  <div className="lg:col-span-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-4">
                    <div className="space-y-2">
                      <h3 className="font-display text-base font-bold text-[#101B3C] dark:text-white">
                        Custom Admin-Added Semesters ({managedSemesters.length})
                      </h3>
                      {managedSemesters.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 bg-[#F5F8FF] dark:bg-slate-800/50 p-5 text-xs text-[#64748B]">
                          Semesters 1–8 are built in by default. Add extra terms (e.g. Semester 9,
                          Honors, Summer Term, M.Tech Sem 1–4) using the form.
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {managedSemesters.map((sem) => (
                            <div
                              key={sem.id}
                              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F8FF]/70 dark:bg-slate-800/50 p-3 flex items-center justify-between gap-3"
                            >
                              <div>
                                <p className="text-xs sm:text-sm font-bold text-[#101B3C] dark:text-white">
                                  {sem.name}
                                </p>
                                <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                                  {sem.academicYear} · Order #{sem.order}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                {onEditSemester && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingSemesterId(sem.id);
                                      setSemName(sem.name);
                                      setSemAcademicYear(sem.academicYear);
                                      setSemOrder(sem.order);
                                    }}
                                    aria-label={`Edit semester ${sem.name}`}
                                    className="p-1.5 rounded-lg border border-blue-200 bg-white text-[#155EEF] hover:bg-[#EAF3FF] cursor-pointer"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                {onDeleteSemester && (
                                  <button
                                    type="button"
                                    onClick={() => void onDeleteSemester(sem.id)}
                                    aria-label={`Delete semester ${sem.name}`}
                                    className="p-1.5 rounded-lg border border-slate-200 bg-white text-rose-600 hover:bg-rose-50 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-2">
                        Standard Engineering Semesters
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {SEMESTER_OPTIONS.map((sem) => (
                          <span
                            key={sem}
                            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1 text-xs font-semibold text-[#101B3C] dark:text-slate-200"
                          >
                            {sem}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      )}

      {/* Embedded In-App PDF Preview Modal */}
      {previewPdf && (
        <div
          className="fixed inset-0 z-50 bg-[#071F50]/65 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${previewPdf.title}`}
        >
          <div className="w-full max-w-5xl h-[88vh] rounded-2xl border border-slate-200 bg-white shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-[#F5F8FF]">
              <div className="min-w-0">
                <h3 className="font-display text-sm sm:text-base font-bold text-[#101B3C] truncate">
                  {previewPdf.title}
                </h3>
                <p className="text-xs text-[#64748B] truncate">
                  {previewPdf.branch} · {previewPdf.subject} · {previewPdf.semester}
                  {previewPdf.regulation ? ` · ${previewPdf.regulation}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={previewPdf.downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#101B3C] hover:bg-[#EAF3FF]"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open in New Tab</span>
                </a>
                <button
                  type="button"
                  onClick={() => void handleRealDownload(previewPdf)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#155EEF] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1049C7] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewPdf(null)}
                  aria-label="Close PDF preview"
                  className="p-1.5 rounded-xl text-slate-500 hover:bg-slate-200 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="relative flex-1 bg-slate-100">
              {previewLoading && !previewError && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/80 z-10 pointer-events-none">
                  <Loader2 className="w-6 h-6 animate-spin text-[#155EEF]" />
                  <span className="text-xs font-semibold text-[#101B3C]">
                    Loading embedded PDF preview...
                  </span>
                </div>
              )}
              {previewError ? (
                <div className="h-full flex flex-col items-center justify-center p-8 text-center space-y-3">
                  <AlertCircle className="w-10 h-10 text-rose-600" />
                  <h4 className="font-display text-base font-bold text-[#101B3C]">
                    Unable to Display Embedded PDF
                  </h4>
                  <p className="text-xs sm:text-sm text-[#64748B] max-w-md">{previewError}</p>
                  <div className="flex gap-2">
                    <a
                      href={previewPdf.downloadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#155EEF] px-4 py-2 text-xs font-semibold text-white"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open Direct Firebase PDF</span>
                    </a>
                  </div>
                </div>
              ) : (
                <iframe
                  src={`${previewPdf.downloadUrl}#toolbar=1`}
                  title={previewPdf.title}
                  onLoad={() => setPreviewLoading(false)}
                  onError={() => {
                    setPreviewLoading(false);
                    setPreviewError(
                      "Your browser blocked inline PDF embedding or the storage file could not be reached. Use Open in New Tab or Download PDF above."
                    );
                  }}
                  className="w-full h-full border-0"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Request Course PDF Modal */}
      {requestModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#071F50]/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Request Course PDF"
        >
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-[#F5F8FF]">
              <div>
                <h2 className="font-display text-lg font-bold text-[#101B3C]">
                  Request Missing Course PDF
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Saved under your account. We notify you as soon as an admin publishes it.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRequestModalOpen(false)}
                aria-label="Close request modal"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRequestSubmit} className="p-6 space-y-4">
              {reqError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                  {reqError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Engineering Branch
                </label>
                <select
                  value={reqBranch}
                  onChange={(e) => setReqBranch(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-3 py-2 text-sm text-[#101B3C]"
                >
                  {allBranchNames.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Course / Program Name
                  </label>
                  <input
                    type="text"
                    required
                    value={reqCourseName}
                    onChange={(e) => setReqCourseName(e.target.value)}
                    placeholder="e.g., B.Tech CSE Core"
                    className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-3 py-2 text-sm text-[#101B3C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Subject Name
                  </label>
                  <input
                    type="text"
                    required
                    value={reqSubjectName}
                    onChange={(e) => setReqSubjectName(e.target.value)}
                    placeholder="e.g., Operating Systems"
                    className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-3 py-2 text-sm text-[#101B3C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Regulation
                  </label>
                  <select
                    value={reqRegulation}
                    onChange={(e) => setReqRegulation(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-2.5 py-2 text-xs text-[#101B3C]"
                  >
                    {REGULATION_OPTIONS.map((reg) => (
                      <option key={reg} value={reg}>
                        {reg}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Year</label>
                  <select
                    value={reqAcademicYear}
                    onChange={(e) => setReqAcademicYear(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-2.5 py-2 text-xs text-[#101B3C]"
                  >
                    {ACADEMIC_YEAR_OPTIONS.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Semester
                  </label>
                  <select
                    value={reqSemester}
                    onChange={(e) => setReqSemester(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-2.5 py-2 text-xs text-[#101B3C]"
                  >
                    {allSemesterNames.map((sem) => (
                      <option key={sem} value={sem}>
                        {sem}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Module / Unit
                  </label>
                  <input
                    type="text"
                    value={reqModuleUnit}
                    onChange={(e) => setReqModuleUnit(e.target.value)}
                    placeholder="Unit 1"
                    className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-2.5 py-2 text-xs text-[#101B3C]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Material Category
                </label>
                <select
                  value={reqMaterialType}
                  onChange={(e) => setReqMaterialType(e.target.value as CoursePdfMaterialType)}
                  className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-3 py-2 text-sm text-[#101B3C]"
                >
                  {PDF_MATERIAL_CATEGORIES.map((mt) => (
                    <option key={mt} value={mt}>
                      {mt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Additional Details
                </label>
                <textarea
                  rows={3}
                  value={reqDescription}
                  onChange={(e) => setReqDescription(e.target.value)}
                  placeholder="Mention specific topics, syllabus unit, or exam paper year..."
                  className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-3 py-2 text-sm text-[#101B3C]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRequestModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reqSubmitting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#155EEF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1049C7] disabled:opacity-60 cursor-pointer"
                >
                  {reqSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Submit PDF Request</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Upload Course PDF Modal */}
      {uploadModalOpen && canManageLibrary && (
        <div
          className="fixed inset-0 z-50 bg-[#071F50]/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Admin Upload Course PDF"
        >
          <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-[#F5F8FF]">
              <div>
                <h2 className="font-display text-lg font-bold text-[#101B3C]">
                  {fulfillRequestId
                    ? "Admin Upload & Fulfill Student PDF Request"
                    : "Admin Upload Course PDF"}
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Uploads authentic PDFs to Firebase Storage and stores verified metadata in
                  Firestore.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUploadModalOpen(false)}
                aria-label="Close upload modal"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="p-6 space-y-4">
              {uploadError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                  {uploadError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Actual PDF File (.pdf, valid %PDF signature, max 25 MB)
                </label>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  required
                  onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)}
                  className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-3 py-2 text-xs text-slate-700"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    PDF Title
                  </label>
                  <input
                    type="text"
                    required
                    value={upTitle}
                    onChange={(e) => setUpTitle(e.target.value)}
                    placeholder="e.g., DBMS Module 1-3 Complete Notes"
                    className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-3 py-2 text-sm text-[#101B3C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Subject Name
                  </label>
                  <input
                    type="text"
                    required
                    value={upSubject}
                    onChange={(e) => setUpSubject(e.target.value)}
                    placeholder="e.g., Database Management Systems"
                    className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-3 py-2 text-sm text-[#101B3C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Engineering Branch
                  </label>
                  <select
                    value={upBranch}
                    onChange={(e) => setUpBranch(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-3 py-2 text-sm text-[#101B3C]"
                  >
                    {allBranchNames.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Material Category
                  </label>
                  <select
                    value={upMaterialType}
                    onChange={(e) => setUpMaterialType(e.target.value as CoursePdfMaterialType)}
                    className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-3 py-2 text-sm text-[#101B3C]"
                  >
                    {PDF_MATERIAL_CATEGORIES.map((mt) => (
                      <option key={mt} value={mt}>
                        {mt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Regulation
                  </label>
                  <select
                    value={upRegulation}
                    onChange={(e) => setUpRegulation(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-2.5 py-2 text-xs text-[#101B3C]"
                  >
                    {REGULATION_OPTIONS.map((reg) => (
                      <option key={reg} value={reg}>
                        {reg}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Academic Year
                  </label>
                  <select
                    value={upYear}
                    onChange={(e) => setUpYear(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-2.5 py-2 text-xs text-[#101B3C]"
                  >
                    {ACADEMIC_YEAR_OPTIONS.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Semester
                  </label>
                  <select
                    value={upSemester}
                    onChange={(e) => setUpSemester(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-2.5 py-2 text-xs text-[#101B3C]"
                  >
                    {allSemesterNames.map((sem) => (
                      <option key={sem} value={sem}>
                        {sem}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Module / Unit
                  </label>
                  <input
                    type="text"
                    value={upModuleUnit}
                    onChange={(e) => setUpModuleUnit(e.target.value)}
                    placeholder="Unit 1 / Module 1"
                    className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-2.5 py-2 text-xs text-[#101B3C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Subject Domain
                  </label>
                  <select
                    value={upCategory}
                    onChange={(e) => setUpCategory(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-3 py-2 text-xs text-[#101B3C]"
                  >
                    {COURSE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Publish Visibility
                  </label>
                  <select
                    value={upPublishImmediately ? "published" : "draft"}
                    onChange={(e) => setUpPublishImmediately(e.target.value === "published")}
                    className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-3 py-2 text-xs text-[#101B3C]"
                  >
                    <option value="published">Publish immediately to all students</option>
                    <option value="draft">Save as Unpublished Draft (Admins only)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={upDescription}
                  onChange={(e) => setUpDescription(e.target.value)}
                  placeholder="Summary of topics, units, or syllabus covered in this PDF..."
                  className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-3 py-2 text-sm text-[#101B3C]"
                />
              </div>

              <label className="flex items-start gap-2.5 rounded-xl border border-blue-200/70 bg-[#EAF3FF]/60 p-3 text-xs text-[#101B3C] cursor-pointer">
                <input
                  type="checkbox"
                  checked={upRightsConfirmed}
                  onChange={(e) => setUpRightsConfirmed(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-[#155EEF]"
                />
                <span>
                  I confirm this PDF is authorized college study material, original notes, or an
                  openly licensed/official educational resource (no unauthorized copyrighted
                  textbooks or paid materials).
                </span>
              </label>

              {uploading && (
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-[#155EEF] font-semibold">
                    <span>Uploading PDF to Firebase Storage...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-blue-100 overflow-hidden">
                    <div
                      className="h-full bg-[#155EEF] transition-all"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setUploadModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#155EEF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1049C7] disabled:opacity-60 cursor-pointer"
                >
                  {uploading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{upPublishImmediately ? "Upload & Publish PDF" : "Upload as Draft"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Edit Course PDF Modal */}
      {editingPdf && canManageLibrary && onEditPdf && (
        <div
          className="fixed inset-0 z-50 bg-[#071F50]/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Edit ${editingPdf.title}`}
        >
          <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-[#F5F8FF]">
              <div>
                <h2 className="font-display text-lg font-bold text-[#101B3C]">
                  Edit Course PDF Details
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Update metadata, visibility, or optionally replace the underlying Firebase Storage
                  PDF file.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingPdf(null)}
                aria-label="Close edit PDF modal"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditPdfSubmit} className="p-6 space-y-4">
              {editPdfError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                  {editPdfError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    PDF Title
                  </label>
                  <input
                    type="text"
                    required
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-3 py-2 text-sm text-[#101B3C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Subject Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editSubject}
                    onChange={(e) => setEditSubject(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-3 py-2 text-sm text-[#101B3C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Engineering Branch
                  </label>
                  <select
                    value={editBranch}
                    onChange={(e) => setEditBranch(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-3 py-2 text-sm text-[#101B3C]"
                  >
                    {allBranchNames.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Material Category
                  </label>
                  <select
                    value={editMaterialType}
                    onChange={(e) => setEditMaterialType(e.target.value as CoursePdfMaterialType)}
                    className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-3 py-2 text-sm text-[#101B3C]"
                  >
                    {PDF_MATERIAL_CATEGORIES.map((mt) => (
                      <option key={mt} value={mt}>
                        {mt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Regulation
                  </label>
                  <select
                    value={editRegulation}
                    onChange={(e) => setEditRegulation(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-2.5 py-2 text-xs text-[#101B3C]"
                  >
                    {REGULATION_OPTIONS.map((reg) => (
                      <option key={reg} value={reg}>
                        {reg}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Academic Year
                  </label>
                  <select
                    value={editYear}
                    onChange={(e) => setEditYear(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-2.5 py-2 text-xs text-[#101B3C]"
                  >
                    {ACADEMIC_YEAR_OPTIONS.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Semester
                  </label>
                  <select
                    value={editSemester}
                    onChange={(e) => setEditSemester(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-2.5 py-2 text-xs text-[#101B3C]"
                  >
                    {allSemesterNames.map((sem) => (
                      <option key={sem} value={sem}>
                        {sem}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Module / Unit
                  </label>
                  <input
                    type="text"
                    value={editModuleUnit}
                    onChange={(e) => setEditModuleUnit(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-2.5 py-2 text-xs text-[#101B3C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Subject Domain
                  </label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-3 py-2 text-xs text-[#101B3C]"
                  >
                    {COURSE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Publish Visibility
                  </label>
                  <select
                    value={editIsAvailable ? "published" : "draft"}
                    onChange={(e) => setEditIsAvailable(e.target.value === "published")}
                    className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-3 py-2 text-xs text-[#101B3C]"
                  >
                    <option value="published">Published (Visible to all students)</option>
                    <option value="draft">Unpublished Draft (Admins only)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-3 py-2 text-sm text-[#101B3C]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Optional: Replace PDF File (Current: {editingPdf.fileName || "Uploaded PDF"})
                </label>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(e) => setEditReplacementFile(e.target.files?.[0] ?? null)}
                  className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-3 py-2 text-xs text-slate-700"
                />
              </div>

              {savingEditPdf && editReplacementFile && (
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-[#155EEF] font-semibold">
                    <span>Uploading replacement PDF to Firebase Storage...</span>
                    <span>{editProgress}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-blue-100 overflow-hidden">
                    <div
                      className="h-full bg-[#155EEF] transition-all"
                      style={{ width: `${editProgress}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingPdf(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEditPdf}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#155EEF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1049C7] disabled:opacity-60 cursor-pointer"
                >
                  {savingEditPdf && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Add / Edit Engineering Branch Modal */}
      {branchModalOpen && canManageLibrary && (onAddBranch || onEditBranch) && (
        <div
          className="fixed inset-0 z-50 bg-[#071F50]/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingBranchId ? "Edit Engineering Branch" : "Add Engineering Branch"}
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-[#F5F8FF]">
              <h2 className="font-display text-base font-bold text-[#101B3C]">
                {editingBranchId ? "Edit Engineering Branch" : "Add Engineering Branch"}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setBranchModalOpen(false);
                  setEditingBranchId(null);
                }}
                aria-label="Close branch modal"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddBranchSubmit} className="p-6 space-y-4">
              {branchError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                  {branchError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Branch Name
                </label>
                <input
                  type="text"
                  required
                  value={newBranchName}
                  onChange={(e) => setNewBranchName(e.target.value)}
                  placeholder="e.g., Aerospace Engineering"
                  className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-3 py-2 text-sm text-[#101B3C]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Short Label
                </label>
                <input
                  type="text"
                  required
                  value={newBranchShort}
                  onChange={(e) => setNewBranchShort(e.target.value)}
                  placeholder="e.g., Aerospace"
                  className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-3 py-2 text-sm text-[#101B3C]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Key Subjects Summary
                </label>
                <input
                  type="text"
                  value={newBranchDesc}
                  onChange={(e) => setNewBranchDesc(e.target.value)}
                  placeholder="e.g., Aerodynamics, Propulsion, Avionics"
                  className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-3 py-2 text-sm text-[#101B3C]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setBranchModalOpen(false);
                    setEditingBranchId(null);
                  }}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingBranch}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#155EEF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1049C7] disabled:opacity-60 cursor-pointer"
                >
                  {addingBranch && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingBranchId ? "Update Branch" : "Save Branch"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Fulfill Request with Existing Published PDF Modal */}
      {fulfillModalReq && canManageLibrary && (
        <div
          className="fixed inset-0 z-50 bg-[#071F50]/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Fulfill Request with Published PDF"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-[#F5F8FF]">
              <h2 className="font-display text-base font-bold text-[#101B3C]">
                Link Published PDF &amp; Notify Student
              </h2>
              <button
                type="button"
                onClick={() => setFulfillModalReq(null)}
                aria-label="Close fulfill modal"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleFulfillWithExistingSubmit} className="p-6 space-y-4">
              <p className="text-xs text-[#64748B]">
                Request: <strong>{fulfillModalReq.subjectName}</strong> ({fulfillModalReq.branch} ·{" "}
                {fulfillModalReq.semester})
              </p>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Select Published PDF
                </label>
                <select
                  required
                  value={selectedFulfillPdfId}
                  onChange={(e) => setSelectedFulfillPdfId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-3 py-2 text-xs text-[#101B3C]"
                >
                  {publishedAccessiblePdfs.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.branch} · {p.semester})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Optional Note to Student
                </label>
                <input
                  type="text"
                  value={adminStatusNote}
                  onChange={(e) => setAdminStatusNote(e.target.value)}
                  placeholder="e.g., Published under R22 Complete subject notes."
                  className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] px-3 py-2 text-xs text-[#101B3C]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFulfillModalReq(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  Mark Available &amp; Notify
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
