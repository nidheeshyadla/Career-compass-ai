export interface EngineeringBranchOption {
  value: string;
  label: string;
  shortLabel: string;
  relatedDomains: string[];
  suggestedRoles: string[];
  suggestedCategories: string[];
  defaultSkills: string[];
}

export const CUSTOM_BRANCH_OPTION = "Other / Custom Domain";

export const ENGINEERING_BRANCHES: EngineeringBranchOption[] = [
  {
    value: "Artificial Intelligence and Machine Learning (AI & ML)",
    label: "Artificial Intelligence and Machine Learning (AI & ML)",
    shortLabel: "AI & ML",
    relatedDomains: ["AI & ML", "Data & AI", "Software Engineering"],
    suggestedRoles: ["Applied AI / ML Intern", "Junior Machine Learning Engineer", "Python AI Developer"],
    suggestedCategories: ["AI & ML Internships", "Python Developer Internships", "Graduate Jobs"],
    defaultSkills: ["Python", "NumPy", "Pandas", "Machine Learning", "Git"],
  },
  {
    value: "Artificial Intelligence and Data Science (AI & DS)",
    label: "Artificial Intelligence and Data Science (AI & DS)",
    shortLabel: "AI & DS",
    relatedDomains: ["Data & AI", "AI & DS", "Data Analytics"],
    suggestedRoles: ["AI & Data Science Intern", "Junior Data Analyst", "Data Science Trainee"],
    suggestedCategories: ["AI & Data Science Internships", "Data Analyst Internships", "AI & ML Internships"],
    defaultSkills: ["Python", "SQL", "Pandas", "Statistics", "Data Visualization"],
  },
  {
    value: "Artificial Intelligence and Electronics & Communication (AI & EC)",
    label: "Artificial Intelligence and Electronics & Communication (AI & EC)",
    shortLabel: "AI & EC",
    relatedDomains: ["Electronics & Communication", "Robotics & IoT", "AI & ML"],
    suggestedRoles: ["Embedded AI Intern", "Edge AI & Signal Processing Trainee", "IoT Systems Intern"],
    suggestedCategories: ["Electronics and Communication Internships", "Robotics and IoT Internships", "AI & ML Internships"],
    defaultSkills: ["Python", "C/C++", "Embedded Systems", "Signal Processing", "Machine Learning"],
  },
  {
    value: "Computer Science Engineering (CSE)",
    label: "Computer Science Engineering (CSE)",
    shortLabel: "CSE",
    relatedDomains: ["Software Engineering", "Cloud & DevOps", "Cyber Security"],
    suggestedRoles: ["Junior Full-Stack Developer", "Software Development Intern", "Backend Developer Intern"],
    suggestedCategories: ["Software Development Internships", "Web Development Internships", "Fresher Jobs"],
    defaultSkills: ["HTML", "CSS", "JavaScript", "React", "Git", "Python"],
  },
  {
    value: "Information Technology (IT)",
    label: "Information Technology (IT)",
    shortLabel: "IT",
    relatedDomains: ["Software Engineering", "Cloud & DevOps", "Product & UX"],
    suggestedRoles: ["Web Development Intern", "Cloud & DevOps Junior Intern", "Junior Software Engineer"],
    suggestedCategories: ["Web Development Internships", "Cloud Computing Internships", "Software Development Internships"],
    defaultSkills: ["JavaScript", "SQL", "HTML", "CSS", "Linux", "Git"],
  },
  {
    value: "Electronics and Communication Engineering (ECE)",
    label: "Electronics and Communication Engineering (ECE)",
    shortLabel: "ECE",
    relatedDomains: ["Electronics & Communication", "Robotics & IoT", "Electrical & Electronics"],
    suggestedRoles: ["Embedded Systems Intern", "VLSI / Digital Design Trainee", "Hardware Testing Intern"],
    suggestedCategories: ["Electronics and Communication Internships", "Robotics and IoT Internships", "Graduate Jobs"],
    defaultSkills: ["C", "Digital Electronics", "Microcontrollers", "MATLAB", "PCB Basics"],
  },
  {
    value: "Electrical and Electronics Engineering (EEE)",
    label: "Electrical and Electronics Engineering (EEE)",
    shortLabel: "EEE",
    relatedDomains: ["Electrical & Electronics", "Electronics & Communication", "Robotics & IoT"],
    suggestedRoles: ["Electrical Systems Intern", "Power Electronics Trainee", "Automation & Control Intern"],
    suggestedCategories: ["Electrical and Electronics Internships", "Robotics and IoT Internships", "Fresher Jobs"],
    defaultSkills: ["Circuit Analysis", "MATLAB", "PLC Basics", "Power Systems", "AutoCAD Electrical"],
  },
  {
    value: "Mechanical Engineering",
    label: "Mechanical Engineering",
    shortLabel: "Mechanical",
    relatedDomains: ["Mechanical Engineering", "Robotics & IoT"],
    suggestedRoles: ["CAD & Mechanical Design Intern", "Manufacturing & Quality Intern", "Thermal Systems Trainee"],
    suggestedCategories: ["Mechanical Engineering Internships", "Robotics and IoT Internships", "Graduate Jobs"],
    defaultSkills: ["AutoCAD", "SolidWorks", "Thermodynamics", "Engineering Drawing", "MATLAB"],
  },
  {
    value: "Civil Engineering",
    label: "Civil Engineering",
    shortLabel: "Civil",
    relatedDomains: ["Civil Engineering"],
    suggestedRoles: ["Site & Structural Engineering Intern", "AutoCAD Civil Drafting Trainee", "Project Planning Intern"],
    suggestedCategories: ["Civil Engineering Internships", "Fresher Jobs", "Graduate Jobs"],
    defaultSkills: ["AutoCAD", "Surveying", "Structural Analysis", "Estimation & Costing", "Excel"],
  },
  {
    value: "Cyber Security",
    label: "Cyber Security",
    shortLabel: "Cyber Security",
    relatedDomains: ["Cyber Security", "Cloud & DevOps", "Software Engineering"],
    suggestedRoles: ["Cyber Security Analyst Intern", "SOC & Network Security Trainee", "Application Security Intern"],
    suggestedCategories: ["Cyber Security Internships", "Cloud Computing Internships", "Software Development Internships"],
    defaultSkills: ["Linux", "Networking", "OWASP Basics", "Python", "Wireshark"],
  },
  {
    value: "Cybernetics",
    label: "Cybernetics",
    shortLabel: "Cybernetics",
    relatedDomains: ["Robotics & IoT", "AI & ML", "Electronics & Communication"],
    suggestedRoles: ["Control & Autonomous Systems Intern", "AI & Systems Modeling Trainee", "Robotics Intern"],
    suggestedCategories: ["Robotics and IoT Internships", "AI & ML Internships", "Other Engineering Internships"],
    defaultSkills: ["Python", "Control Systems", "C++", "Linear Algebra", "Simulation"],
  },
  {
    value: "Data Science",
    label: "Data Science",
    shortLabel: "Data Science",
    relatedDomains: ["Data & AI", "Data Analytics"],
    suggestedRoles: ["Data Analyst Intern", "Junior Data Scientist", "Business Intelligence Trainee"],
    suggestedCategories: ["Data Analyst Internships", "AI & Data Science Internships", "Python Developer Internships"],
    defaultSkills: ["Python", "SQL", "Excel", "Statistics", "Data Visualization"],
  },
  {
    value: "Internet of Things (IoT)",
    label: "Internet of Things (IoT)",
    shortLabel: "IoT",
    relatedDomains: ["Robotics & IoT", "Electronics & Communication", "Cloud & DevOps"],
    suggestedRoles: ["IoT Firmware & Sensor Intern", "Embedded IoT Developer", "Smart Systems Trainee"],
    suggestedCategories: ["Robotics and IoT Internships", "Electronics and Communication Internships", "Cloud Computing Internships"],
    defaultSkills: ["C/C++", "ESP32 / Arduino", "MQTT", "Python", "Sensors & Protocols"],
  },
  {
    value: "Robotics and Automation",
    label: "Robotics and Automation",
    shortLabel: "Robotics",
    relatedDomains: ["Robotics & IoT", "Mechanical Engineering", "Electronics & Communication"],
    suggestedRoles: ["Robotics Software Intern", "PLC & Industrial Automation Trainee", "Mechatronics Intern"],
    suggestedCategories: ["Robotics and IoT Internships", "Mechanical Engineering Internships", "Electrical and Electronics Internships"],
    defaultSkills: ["ROS Basics", "Python", "C++", "PLC / Automation", "Control Systems"],
  },
  {
    value: "Computer Science and Business Systems (CSBS)",
    label: "Computer Science and Business Systems (CSBS)",
    shortLabel: "CSBS",
    relatedDomains: ["Product & UX", "Software Engineering", "Data & AI"],
    suggestedRoles: ["Product Intern", "Business & Data Analyst Intern", "Associate Software Developer"],
    suggestedCategories: ["Product Internships", "Data Analyst Internships", "Software Development Internships"],
    defaultSkills: ["SQL", "Python", "Product Thinking", "Excel", "JavaScript"],
  },
  {
    value: CUSTOM_BRANCH_OPTION,
    label: CUSTOM_BRANCH_OPTION,
    shortLabel: "Custom",
    relatedDomains: ["Software Engineering", "Other Engineering"],
    suggestedRoles: ["Entry-Level Engineering Intern", "Graduate Engineer Trainee", "Technical Analyst Intern"],
    suggestedCategories: ["Other Engineering Internships", "Graduate Jobs", "Fresher Jobs"],
    defaultSkills: ["Problem Solving", "Communication", "Excel", "Git"],
  },
];

export const NAMED_ENGINEERING_BRANCH_VALUES = ENGINEERING_BRANCHES.map((b) => b.value).filter(
  (v) => v !== CUSTOM_BRANCH_OPTION
);

export const DEGREE_OPTIONS = [
  "B.Tech",
  "B.E.",
  "B.Sc",
  "BCA",
  "M.Tech",
  "M.Sc",
  "MCA",
  "Diploma in Engineering",
  "Other / Custom Degree",
];

export const CURRENT_YEAR_OPTIONS = [
  "1st Year Undergraduate",
  "2nd Year Undergraduate",
  "3rd Year Undergraduate",
  "4th / Final-Year Undergraduate",
  "Fresh Graduate",
  "Postgraduate Student",
  "Self-Taught / Career Switcher",
];

export const OPPORTUNITY_CATEGORIES_LIST = [
  "AI & ML Internships",
  "AI & Data Science Internships",
  "Data Analyst Internships",
  "Software Development Internships",
  "Web Development Internships",
  "Product Internships",
  "Cyber Security Internships",
  "Cloud Computing Internships",
  "Python Developer Internships",
  "Java Developer Internships",
  "Mechanical Engineering Internships",
  "Civil Engineering Internships",
  "Electrical and Electronics Internships",
  "Electronics and Communication Internships",
  "Robotics and IoT Internships",
  "Fresher Jobs",
  "Graduate Jobs",
  "Other Engineering Internships",
] as const;

export type DetailedOpportunityCategory = (typeof OPPORTUNITY_CATEGORIES_LIST)[number];

export function isNamedBranch(branch: string): boolean {
  return NAMED_ENGINEERING_BRANCH_VALUES.some(
    (b) => b.toLowerCase() === branch.trim().toLowerCase()
  );
}

export function findBranchMetadata(branch: string): EngineeringBranchOption | undefined {
  const clean = branch.trim().toLowerCase();
  if (!clean) return undefined;
  return ENGINEERING_BRANCHES.find(
    (b) =>
      b.value.toLowerCase() === clean ||
      b.shortLabel.toLowerCase() === clean ||
      (clean.includes("computer science") && b.shortLabel === "CSE")
  );
}

export function inferRelevantCategories(
  targetRole: string,
  branch: string,
  interests: string[] = []
): string[] {
  const matched = new Set<string>();

  const branchMeta = findBranchMetadata(branch);
  if (branchMeta) {
    branchMeta.suggestedCategories.forEach((cat) => matched.add(cat));
  }

  const addMatchesFromText = (text: string) => {
    const lower = text.toLowerCase();
    if (/ai\s*&\s*ml|machine learning|\bml\b|deep learning|nlp|llm|\bai\b/i.test(lower)) {
      matched.add("AI & ML Internships");
    }
    if (/data science|ai\s*&\s*ds|\bds\b/i.test(lower)) {
      matched.add("AI & Data Science Internships");
    }
    if (/data analyst|analytics|sql|power bi|tableau|business intelligence/i.test(lower)) {
      matched.add("Data Analyst Internships");
    }
    if (/software|full.?stack|sde|backend|\bcse\b|computer science/i.test(lower)) {
      matched.add("Software Development Internships");
    }
    if (/web|frontend|react|html|css|javascript|typescript/i.test(lower)) {
      matched.add("Web Development Internships");
    }
    if (/product|\bpm\b|\bux\b|\bui\b|csbs|business systems/i.test(lower)) {
      matched.add("Product Internships");
    }
    if (/cyber|security|soc|pentest|infosec/i.test(lower)) {
      matched.add("Cyber Security Internships");
    }
    if (/cloud|devops|aws|azure|gcp|docker|kubernetes/i.test(lower)) {
      matched.add("Cloud Computing Internships");
    }
    if (/python|django|flask|fastapi/i.test(lower)) {
      matched.add("Python Developer Internships");
    }
    if (/\bjava\b|spring/i.test(lower)) {
      matched.add("Java Developer Internships");
    }
    if (/mechanical|\bcad\b|solidworks|thermal|manufacturing/i.test(lower)) {
      matched.add("Mechanical Engineering Internships");
    }
    if (/civil|structural|surveying|construction/i.test(lower)) {
      matched.add("Civil Engineering Internships");
    }
    if (/electrical|\beee\b|power systems|circuit/i.test(lower)) {
      matched.add("Electrical and Electronics Internships");
    }
    if (/electronics|\bece\b|vlsi|embedded|communication|ai\s*&\s*ec/i.test(lower)) {
      matched.add("Electronics and Communication Internships");
    }
    if (/robotics|\biot\b|internet of things|automation|cybernetics|mechatronics/i.test(lower)) {
      matched.add("Robotics and IoT Internships");
    }
  };

  addMatchesFromText(`${targetRole} ${branch}`);
  addMatchesFromText(interests.join(" "));

  matched.add("Fresher Jobs");
  matched.add("Graduate Jobs");

  if (matched.size <= 2) {
    matched.add("Other Engineering Internships");
  }

  return Array.from(matched).slice(0, 6);
}
