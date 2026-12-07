import { inferRelevantCategories } from "../data/careerDomains";
import {
  findRecommendedLessonForTopic,
  getBranchRoadmapBlueprints,
} from "../data/teluguLearning";
import type {
  CareerProfile,
  CareerRoadmap,
  MissingSkillItem,
  RoadmapActivityBlock,
  RoadmapWeek,
  SkillGapAnalysis,
} from "../types";

export const OFFICIAL_PORTAL_LINKS = [
  {
    name: "National Career Service",
    url: "https://www.ncs.gov.in/",
    description:
      "Official Government of India career portal for students, fresh graduates, and entry-level job seekers.",
  },
  {
    name: "NCS Job Search and Internship Search",
    url: "https://www.ncs.gov.in/Pmis-jobList",
    description:
      "Search live entry-level jobs, internships, and PMIS openings across engineering and graduate categories.",
  },
  {
    name: "AICTE National Internship Portal",
    url: "https://internship.aicte-india.org/",
    description:
      "Official AICTE portal listing technical, engineering, software, core, and public-sector student internships.",
  },
];

export function parseSkillTokens(raw: string): string[] {
  return raw
    .split(/[,;\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s.length <= 40);
}

export function formatMinutesAsHoursLabel(minutes: number): string {
  const hrs = Math.round((minutes / 60) * 10) / 10;
  return `${hrs} ${hrs === 1 ? "hour" : "hours"}`;
}

export function buildDailyTimeBreakdown(params: {
  title: string;
  action: string;
  category: string;
  dailyMinutes: number;
  role: string;
  branch?: string;
}): RoadmapActivityBlock[] {
  const total = Math.max(30, Math.min(480, Math.round(params.dailyMinutes || 240)));
  const q1 = Math.floor(total / 4);
  const q2 = Math.floor(total / 4);
  const q3 = Math.floor(total / 4);
  const q4 = total - q1 - q2 - q3;
  const domainHint = params.branch?.trim() ? `${params.branch} (${params.role})` : params.role;

  return [
    {
      label: "Video learning",
      minutes: q1,
      task: `Watch the recommended Telugu YouTube lesson or guided explanation for "${params.title}" (${domainHint}).`,
    },
    {
      label: "Concept understanding",
      minutes: q2,
      task: `Review key definitions, important concepts, and formulas/syntax for "${params.title}".`,
    },
    {
      label: "Practical work",
      minutes: q3,
      task: params.action,
    },
    {
      label: "Revision and testing",
      minutes: q4,
      task: `Complete today's Practice Test, review explanations for any mistakes, and summarize takeaways for ${params.role}.`,
    },
  ];
}

interface RoleKnowledge {
  coreSkills: Array<{
    skill: string;
    priority: "Essential" | "Recommended";
    whyItMatters: string;
    estimatedHours: number;
    learningActivities: string[];
    resources: Array<{ title: string; provider: string; url: string; format: string }>;
  }>;
  projectIdeas: Array<{ title: string; description: string; skillsPracticed: string[] }>;
}

const ROLE_BANK: Array<{ match: RegExp; data: RoleKnowledge }> = [
  {
    match: /ai\s*&\s*ml|machine\s*learning|\bml\b|deep\s*learning|artificial\s*intelligence|\bnlp\b/i,
    data: {
      coreSkills: [
        {
          skill: "Python (NumPy, Pandas & Scikit-Learn)",
          priority: "Essential",
          whyItMatters:
            "Python and its scientific stack power model training, feature engineering, and dataset preprocessing.",
          estimatedHours: 18,
          learningActivities: [
            "Preprocess a tabular dataset in Pandas and train a baseline Scikit-Learn classifier.",
            "Compare train/validation split accuracy and inspect confusion matrices.",
          ],
          resources: [
            {
              title: "Intro to Machine Learning",
              provider: "Kaggle Learn",
              url: "https://www.kaggle.com/learn",
              format: "Interactive Course",
            },
            {
              title: "Scikit-Learn User Guide",
              provider: "Scikit-Learn Docs",
              url: "https://scikit-learn.org/stable/user_guide.html",
              format: "Official Docs",
            },
          ],
        },
        {
          skill: "Linear Algebra & Applied Statistics",
          priority: "Essential",
          whyItMatters:
            "Understanding vectors, gradients, probability, and evaluation metrics prevents black-box mistakes.",
          estimatedHours: 14,
          learningActivities: [
            "Implement precision, recall, F1-score, and RMSE calculations from scratch in Python.",
          ],
          resources: [
            {
              title: "Statistics & Probability",
              provider: "Khan Academy",
              url: "https://www.khanacademy.org/math/statistics-probability",
              format: "Free Course",
            },
          ],
        },
        {
          skill: "Neural Networks (PyTorch / TensorFlow)",
          priority: "Essential",
          whyItMatters:
            "Deep learning frameworks are required for computer vision, NLP, and modern AI internships.",
          estimatedHours: 18,
          learningActivities: [
            "Build and train a small image or text classification model in PyTorch on Colab/local.",
          ],
          resources: [
            {
              title: "PyTorch Tutorials",
              provider: "PyTorch",
              url: "https://pytorch.org/tutorials/",
              format: "Official Tutorials",
            },
          ],
        },
        {
          skill: "SQL & Data Pipelines",
          priority: "Recommended",
          whyItMatters:
            "Real ML teams extract training data directly from relational databases before modeling.",
          estimatedHours: 10,
          learningActivities: [
            "Write 12 SQL aggregation and join queries to build clean model feature tables.",
          ],
          resources: [
            {
              title: "Intro to SQL",
              provider: "Kaggle Learn",
              url: "https://www.kaggle.com/learn",
              format: "Notebook Labs",
            },
          ],
        },
        {
          skill: "Git, Model Evaluation & Deployment Basics",
          priority: "Recommended",
          whyItMatters:
            "Reproducible notebooks, experiment notes, and simple API wrappers make projects portfolio-ready.",
          estimatedHours: 10,
          learningActivities: [
            "Publish 1 trained model behind a simple FastAPI or TypeScript/Node endpoint with README.",
          ],
          resources: [
            {
              title: "AI & Data Scientist Roadmap",
              provider: "roadmap.sh",
              url: "https://roadmap.sh/ai-data-scientist",
              format: "Skill Guide",
            },
          ],
        },
      ],
      projectIdeas: [
        {
          title: "Student Placement Readiness Classifier with Explainable Features",
          description:
            "Train and compare logistic regression and tree-based models on public educational data with error analysis.",
          skillsPracticed: ["Python", "Scikit-Learn", "Evaluation Metrics", "Git"],
        },
        {
          title: "Document / Resume Skill Extractor Prototype",
          description:
            "Build a clean text-processing pipeline matching structured skill taxonomies and documenting precision trade-offs.",
          skillsPracticed: ["Python", "NLP Basics", "Data Cleaning"],
        },
      ],
    },
  },
  {
    match: /data\s*analyst|data\s*science|ai\s*&\s*ds|analytics|business\s*intelligence|\bbi\b/i,
    data: {
      coreSkills: [
        {
          skill: "SQL",
          priority: "Essential",
          whyItMatters:
            "Employers rely on SQL to query relational databases, join tables, and compute KPIs cleanly.",
          estimatedHours: 14,
          learningActivities: [
            "Write 15 SELECT, JOIN, GROUP BY, and HAVING queries on a sample sales dataset.",
            "Practice window functions (ROW_NUMBER, RANK, running totals) on real tables.",
          ],
          resources: [
            {
              title: "Intro to SQL & Advanced SQL",
              provider: "Kaggle Learn",
              url: "https://www.kaggle.com/learn",
              format: "Interactive Course",
            },
            {
              title: "SQL Tutorial & Reference",
              provider: "PostgreSQL Docs",
              url: "https://www.postgresql.org/docs/current/tutorial.html",
              format: "Official Guide",
            },
          ],
        },
        {
          skill: "Python (Pandas & NumPy)",
          priority: "Essential",
          whyItMatters:
            "Python automates data cleaning, missing-value handling, and exploratory analysis beyond spreadsheets.",
          estimatedHours: 16,
          learningActivities: [
            "Load a CSV dataset in Pandas, clean missing rows, and export summary tables.",
            "Create 3 repeatable exploratory notebooks with clear markdown explanations.",
          ],
          resources: [
            {
              title: "Pandas Micro-Course",
              provider: "Kaggle Learn",
              url: "https://www.kaggle.com/learn",
              format: "Notebook Labs",
            },
            {
              title: "Data Analysis with Python",
              provider: "freeCodeCamp",
              url: "https://www.freecodecamp.org/learn",
              format: "Free Curriculum",
            },
          ],
        },
        {
          skill: "Excel & Spreadsheet Modeling",
          priority: "Essential",
          whyItMatters:
            "Entry-level analyst teams use Excel daily for pivot tables, lookup formulas, and stakeholder reports.",
          estimatedHours: 10,
          learningActivities: [
            "Build a multi-tab KPI tracker using XLOOKUP/INDEX-MATCH and Pivot Tables.",
            "Summarize monthly trends with conditional formatting and clean charts.",
          ],
          resources: [
            {
              title: "Data Analyst Roadmap",
              provider: "roadmap.sh",
              url: "https://roadmap.sh/data-analyst",
              format: "Skill Guide",
            },
          ],
        },
        {
          skill: "Data Visualization (Power BI / Tableau)",
          priority: "Essential",
          whyItMatters:
            "Turning raw metrics into scannable executive dashboards helps non-technical teams act on insights.",
          estimatedHours: 12,
          learningActivities: [
            "Design a 1-page interactive dashboard answering 4 concrete business questions.",
            "Write a short 3-bullet insight summary explaining what changed and why.",
          ],
          resources: [
            {
              title: "Data Visualization Basics",
              provider: "Kaggle Learn",
              url: "https://www.kaggle.com/learn",
              format: "Interactive Labs",
            },
          ],
        },
        {
          skill: "Applied Statistics & A/B Testing",
          priority: "Recommended",
          whyItMatters:
            "Statistical thinking prevents misreading noisy metrics and supports experiment evaluation.",
          estimatedHours: 10,
          learningActivities: [
            "Calculate mean, median, variance, and confidence intervals on sample conversion data.",
          ],
          resources: [
            {
              title: "Statistics & Probability Foundations",
              provider: "Khan Academy",
              url: "https://www.khanacademy.org/math/statistics-probability",
              format: "Free Course",
            },
          ],
        },
      ],
      projectIdeas: [
        {
          title: "E-Commerce Sales & Cohort Retention Analysis",
          description:
            "Clean a public order dataset with Python/SQL, measure monthly retention cohorts, and present key revenue drivers.",
          skillsPracticed: ["SQL", "Python", "Excel", "Data Visualization"],
        },
        {
          title: "Student Placement & Course Completion Dashboard",
          description:
            "Build an interactive spreadsheet and chart report comparing completion rates, study hours, and domain trends.",
          skillsPracticed: ["Excel", "Statistics", "Dashboard Storytelling"],
        },
      ],
    },
  },
  {
    match: /cyber\s*security|infosec|\bsoc\b|penetration|network\s*security/i,
    data: {
      coreSkills: [
        {
          skill: "Computer Networking & TCP/IP",
          priority: "Essential",
          whyItMatters:
            "Packet flow, DNS, HTTP/TLS, ports, and subnetting form the foundation of network defense and analysis.",
          estimatedHours: 16,
          learningActivities: [
            "Trace HTTP, DNS, and TLS handshakes using Wireshark on local test traffic.",
          ],
          resources: [
            {
              title: "Cyber Security Roadmap",
              provider: "roadmap.sh",
              url: "https://roadmap.sh/cyber-security",
              format: "Skill Guide",
            },
          ],
        },
        {
          skill: "Linux Administration & Bash Scripting",
          priority: "Essential",
          whyItMatters:
            "Security logs, servers, and diagnostic tools operate primarily inside Linux environments.",
          estimatedHours: 14,
          learningActivities: [
            "Write a Bash script summarizing failed SSH attempts and file permissions safely.",
          ],
          resources: [
            {
              title: "Linux & Security Basics",
              provider: "freeCodeCamp",
              url: "https://www.freecodecamp.org/learn",
              format: "Free Curriculum",
            },
          ],
        },
        {
          skill: "Web Security & OWASP Top 10",
          priority: "Essential",
          whyItMatters:
            "Understanding XSS, SQL injection, CSRF, and broken access control is essential for application security.",
          estimatedHours: 14,
          learningActivities: [
            "Review 5 OWASP Top 10 categories and document how parameterized queries prevent SQLi.",
          ],
          resources: [
            {
              title: "OWASP Top Ten",
              provider: "OWASP",
              url: "https://owasp.org/www-project-top-ten/",
              format: "Official Guide",
            },
          ],
        },
        {
          skill: "Python for Security Automation",
          priority: "Recommended",
          whyItMatters:
            "Automating log parsing, IOC checks, and header audits accelerates SOC analyst workflows.",
          estimatedHours: 10,
          learningActivities: [
            "Build a Python log parser detecting repeated HTTP 401/403 patterns from sample logs.",
          ],
          resources: [
            {
              title: "Python Documentation",
              provider: "Python.org",
              url: "https://docs.python.org/3/tutorial/",
              format: "Official Docs",
            },
          ],
        },
      ],
      projectIdeas: [
        {
          title: "Web Security Header & OWASP Checklist Auditor",
          description:
            "Create a defensive report auditing sample web configs for CSP, HSTS, cookie flags, and input validation.",
          skillsPracticed: ["OWASP", "HTTP/TLS", "Python"],
        },
        {
          title: "Auth Log Anomaly Summary Script",
          description:
            "Parse synthetic server auth logs in Python/Bash to generate incident-ready summary tables.",
          skillsPracticed: ["Linux", "Bash", "Log Analysis"],
        },
      ],
    },
  },
  {
    match: /cloud|devops|aws|azure|gcp|kubernetes|sre/i,
    data: {
      coreSkills: [
        {
          skill: "Linux & Networking Fundamentals",
          priority: "Essential",
          whyItMatters:
            "Cloud VMs, containers, and VPC routing rely directly on Linux processes, SSH, DNS, and ports.",
          estimatedHours: 14,
          learningActivities: [
            "Practice systemd service checks, process monitoring, and firewall rules in a Linux shell.",
          ],
          resources: [
            {
              title: "DevOps Roadmap",
              provider: "roadmap.sh",
              url: "https://roadmap.sh/devops",
              format: "Skill Guide",
            },
          ],
        },
        {
          skill: "Docker & Containerization",
          priority: "Essential",
          whyItMatters:
            "Packaging applications with reproducible Dockerfiles eliminates environment drift across teams.",
          estimatedHours: 12,
          learningActivities: [
            "Write a multi-stage Dockerfile for a Node/Python web app and run it locally.",
          ],
          resources: [
            {
              title: "Docker Getting Started",
              provider: "Docker Docs",
              url: "https://docs.docker.com/get-started/",
              format: "Official Docs",
            },
          ],
        },
        {
          skill: "Cloud Core Services (IAM, Compute, Storage)",
          priority: "Essential",
          whyItMatters:
            "Least-privilege IAM policies, object storage, and managed compute appear in nearly every cloud internship.",
          estimatedHours: 16,
          learningActivities: [
            "Design a secure static + API hosting architecture diagram with least-privilege IAM roles.",
          ],
          resources: [
            {
              title: "AWS Educate",
              provider: "Amazon Web Services",
              url: "https://aws.amazon.com/education/awseducate/",
              format: "Cloud Labs",
            },
          ],
        },
        {
          skill: "CI/CD Pipelines (GitHub Actions)",
          priority: "Recommended",
          whyItMatters:
            "Automated linting, testing, and build checks on pull requests are standard engineering practice.",
          estimatedHours: 10,
          learningActivities: [
            "Create a GitHub Actions workflow running tests and TypeScript checks on every commit.",
          ],
          resources: [
            {
              title: "GitHub Skills",
              provider: "GitHub",
              url: "https://skills.github.com/",
              format: "Interactive Labs",
            },
          ],
        },
      ],
      projectIdeas: [
        {
          title: "Containerized Web App with Automated CI Checks",
          description:
            "Dockerize a sample REST service and wire GitHub Actions to run tests and build verification.",
          skillsPracticed: ["Docker", "CI/CD", "Linux", "Git"],
        },
      ],
    },
  },
  {
    match: /embedded|electronics|\bece\b|ai\s*&\s*ec|vlsi|firmware|microcontroller/i,
    data: {
      coreSkills: [
        {
          skill: "Embedded C / C++ & Pointers",
          priority: "Essential",
          whyItMatters:
            "Firmware and microcontroller roles require deterministic memory handling, bitwise ops, and C/C++ fluency.",
          estimatedHours: 18,
          learningActivities: [
            "Write bitwise register-manipulation helpers and state-machine logic in C.",
          ],
          resources: [
            {
              title: "C Programming Reference",
              provider: "cppreference",
              url: "https://en.cppreference.com/w/c",
              format: "Reference Docs",
            },
          ],
        },
        {
          skill: "Digital Electronics & Microcontrollers (UART/SPI/I2C)",
          priority: "Essential",
          whyItMatters:
            "Interfacing sensors and peripherals over serial buses is core to ECE and embedded internships.",
          estimatedHours: 16,
          learningActivities: [
            "Diagram pin connections and timing basics for UART, I2C, and SPI sensor buses.",
          ],
          resources: [
            {
              title: "Electronics & Circuits",
              provider: "All About Circuits",
              url: "https://www.allaboutcircuits.com/textbook/",
              format: "Free Textbook",
            },
          ],
        },
        {
          skill: "Signal Processing / MATLAB / Python",
          priority: "Recommended",
          whyItMatters:
            "Filtering sensor data and analyzing waveforms bridges ECE theory with practical hardware-software systems.",
          estimatedHours: 12,
          learningActivities: [
            "Plot and apply a moving-average low-pass filter to noisy synthetic sensor telemetry in Python.",
          ],
          resources: [
            {
              title: "Python Scientific Tutorial",
              provider: "NumPy Docs",
              url: "https://numpy.org/learn/",
              format: "Official Guide",
            },
          ],
        },
        {
          skill: "Git & Hardware Documentation",
          priority: "Recommended",
          whyItMatters:
            "Clean schematics, pinout tables, and firmware READMEs help reviewers verify your builds.",
          estimatedHours: 6,
          learningActivities: [
            "Document one microcontroller or Verilog lab on GitHub with block diagram and test notes.",
          ],
          resources: [
            {
              title: "GitHub Skills",
              provider: "GitHub",
              url: "https://skills.github.com/",
              format: "Interactive Labs",
            },
          ],
        },
      ],
      projectIdeas: [
        {
          title: "Sensor Telemetry Logger & Serial Protocol Simulator",
          description:
            "Simulate or read sensor packets over UART, parse frames cleanly in C/Python, and graph trends.",
          skillsPracticed: ["Embedded C", "UART/I2C", "Python", "Documentation"],
        },
      ],
    },
  },
  {
    match: /electrical|\beee\b|power\s*systems|power\s*electronics|\bplc\b/i,
    data: {
      coreSkills: [
        {
          skill: "Circuit Analysis & Power Electronics",
          priority: "Essential",
          whyItMatters:
            "AC/DC analysis, transformers, converters, and protection basics are tested in core electrical interviews.",
          estimatedHours: 16,
          learningActivities: [
            "Solve 10 three-phase load, power factor, and DC-DC buck/boost efficiency calculations.",
          ],
          resources: [
            {
              title: "Electrical Engineering Textbook",
              provider: "All About Circuits",
              url: "https://www.allaboutcircuits.com/textbook/",
              format: "Free Textbook",
            },
          ],
        },
        {
          skill: "MATLAB / Simulink Modeling",
          priority: "Essential",
          whyItMatters:
            "Simulating motor drives, inverters, and control loops demonstrates practical analytical readiness.",
          estimatedHours: 14,
          learningActivities: [
            "Model an RLC step response and PID tuning comparison with clean response plots.",
          ],
          resources: [
            {
              title: "Control & Math Foundations",
              provider: "Khan Academy",
              url: "https://www.khanacademy.org/math/differential-equations",
              format: "Free Course",
            },
          ],
        },
        {
          skill: "PLC Logic & Industrial Automation Basics",
          priority: "Recommended",
          whyItMatters:
            "Ladder logic, relays, and SCADA basics connect core EEE concepts to factory and utility systems.",
          estimatedHours: 12,
          learningActivities: [
            "Draft ladder-logic diagrams for a 3-sensor conveyor interlock and fault alarm.",
          ],
          resources: [
            {
              title: "Industrial Instrumentation & Automation",
              provider: "NPTEL",
              url: "https://nptel.ac.in/",
              format: "Video Lectures",
            },
          ],
        },
      ],
      projectIdeas: [
        {
          title: "Solar MPPT & Battery Charge Profile Simulation",
          description:
            "Analyze irradiance vs. converter duty-cycle behavior and document efficiency trade-offs clearly.",
          skillsPracticed: ["Power Electronics", "Simulation", "Circuit Analysis"],
        },
      ],
    },
  },
  {
    match: /mechanical|cad|solidworks|thermal|manufacturing|mechatronics/i,
    data: {
      coreSkills: [
        {
          skill: "3D CAD & Technical Drafting (SolidWorks / AutoCAD)",
          priority: "Essential",
          whyItMatters:
            "Part modeling, assemblies, tolerances (GD&T), and engineering drawings are core to mechanical internships.",
          estimatedHours: 18,
          learningActivities: [
            "Create a 3-part mechanical bracket assembly with orthographic drawings and dimension tolerances.",
          ],
          resources: [
            {
              title: "NPTEL Mechanical Engineering Courses",
              provider: "NPTEL",
              url: "https://nptel.ac.in/",
              format: "Free Lectures",
            },
          ],
        },
        {
          skill: "Strength of Materials & Thermodynamics",
          priority: "Essential",
          whyItMatters:
            "Stress-strain analysis, bending moments, and heat-transfer calculations underpin core design reviews.",
          estimatedHours: 14,
          learningActivities: [
            "Document hand calculations for cantilever beam stress and factor-of-safety checks.",
          ],
          resources: [
            {
              title: "MIT OpenCourseWare Mechanical",
              provider: "MIT OCW",
              url: "https://ocw.mit.edu/search/?d=Mechanical%20Engineering",
              format: "Open Courseware",
            },
          ],
        },
        {
          skill: "Python / Excel for Engineering Calculations",
          priority: "Recommended",
          whyItMatters:
            "Automating parametric sizing tables and test-rig measurements saves hours during design iterations.",
          estimatedHours: 10,
          learningActivities: [
            "Build an Excel/Python calculator computing gear ratios, torque, and bearing load limits.",
          ],
          resources: [
            {
              title: "Python Tutorial",
              provider: "Python.org",
              url: "https://docs.python.org/3/tutorial/",
              format: "Official Guide",
            },
          ],
        },
      ],
      projectIdeas: [
        {
          title: "Parametric Fixture Design & Stress Calculation Portfolio",
          description:
            "Present a CAD assembly alongside hand stress checks, material selection, and manufacturing notes.",
          skillsPracticed: ["CAD", "GD&T", "Strength of Materials"],
        },
      ],
    },
  },
  {
    match: /civil|structural|surveying|construction|geotechnical/i,
    data: {
      coreSkills: [
        {
          skill: "AutoCAD Drafting & Site Plans",
          priority: "Essential",
          whyItMatters:
            "Reading and producing accurate floor plans, sections, and reinforcement schedules is essential on site and in design.",
          estimatedHours: 16,
          learningActivities: [
            "Draft a complete residential plan with layers, dimensions, and foundation schedule.",
          ],
          resources: [
            {
              title: "NPTEL Civil Engineering Courses",
              provider: "NPTEL",
              url: "https://nptel.ac.in/",
              format: "Free Lectures",
            },
          ],
        },
        {
          skill: "Structural Analysis & Quantity Estimation",
          priority: "Essential",
          whyItMatters:
            "Shear force, bending moment, concrete mix, and BBS estimation form core graduate civil interview checks.",
          estimatedHours: 14,
          learningActivities: [
            "Prepare an Excel bar-bending schedule and concrete volume estimate for a sample slab/beam.",
          ],
          resources: [
            {
              title: "MIT OCW Civil & Environmental",
              provider: "MIT OCW",
              url: "https://ocw.mit.edu/search/?d=Civil%20and%20Environmental%20Engineering",
              format: "Open Courseware",
            },
          ],
        },
        {
          skill: "Project Scheduling & Excel BOQ",
          priority: "Recommended",
          whyItMatters:
            "Tracking quantities, milestones, and site checklists prepares graduates for project engineering roles.",
          estimatedHours: 10,
          learningActivities: [
            "Build a 6-week Gantt task schedule and Bill of Quantities template in Excel.",
          ],
          resources: [
            {
              title: "Engineering Cost & Planning Basics",
              provider: "NPTEL",
              url: "https://nptel.ac.in/",
              format: "Course Track",
            },
          ],
        },
      ],
      projectIdeas: [
        {
          title: "G+1 Structural Plan & Quantity Estimation Report",
          description:
            "Combine CAD plan sheets, load assumptions, and an Excel BOQ summary in one neat portfolio PDF.",
          skillsPracticed: ["AutoCAD", "Estimation", "Structural Basics"],
        },
      ],
    },
  },
  {
    match: /robotics|iot|internet\s*of\s*things|cybernetics|automation/i,
    data: {
      coreSkills: [
        {
          skill: "C/C++ & Python for Hardware Control",
          priority: "Essential",
          whyItMatters:
            "Microcontroller loops run in C/C++, while telemetry analytics, kinematics, and ROS scripts often use Python.",
          estimatedHours: 16,
          learningActivities: [
            "Implement a PID control loop simulation in Python and port the step math cleanly.",
          ],
          resources: [
            {
              title: "ROS 2 Official Tutorials",
              provider: "ROS Docs",
              url: "https://docs.ros.org/en/humble/Tutorials.html",
              format: "Official Tutorials",
            },
          ],
        },
        {
          skill: "IoT Protocols (MQTT, HTTP, REST) & Sensors",
          priority: "Essential",
          whyItMatters:
            "Reliable device-to-cloud telemetry requires understanding publish/subscribe topics, JSON payloads, and retries.",
          estimatedHours: 14,
          learningActivities: [
            "Build a simulated sensor publisher sending JSON readings and handling reconnect logic.",
          ],
          resources: [
            {
              title: "MQTT Essentials",
              provider: "HiveMQ / MQTT",
              url: "https://mqtt.org/",
              format: "Protocol Docs",
            },
          ],
        },
        {
          skill: "Control Systems & Edge Computing Basics",
          priority: "Recommended",
          whyItMatters:
            "Feedback stability, sensor fusion, and edge latency decisions define autonomous and cybernetic systems.",
          estimatedHours: 12,
          learningActivities: [
            "Document a block diagram for sensor -> filter -> actuator feedback with failure modes.",
          ],
          resources: [
            {
              title: "NPTEL Robotics & Control",
              provider: "NPTEL",
              url: "https://nptel.ac.in/",
              format: "Lecture Series",
            },
          ],
        },
      ],
      projectIdeas: [
        {
          title: "Smart Edge Telemetry & Anomaly Alert Prototype",
          description:
            "Stream simulated temperature/vibration readings via Python/MQTT into a lightweight dashboard.",
          skillsPracticed: ["Python", "IoT Protocols", "Control Logic"],
        },
      ],
    },
  },
  {
    match: /java\b|spring\s*boot/i,
    data: {
      coreSkills: [
        {
          skill: "Core Java & Object-Oriented Design",
          priority: "Essential",
          whyItMatters:
            "Collections, streams, exception handling, and SOLID principles are evaluated heavily in Java interviews.",
          estimatedHours: 18,
          learningActivities: [
            "Build a modular Java CLI inventory or booking system using Collections and unit tests.",
          ],
          resources: [
            {
              title: "Java Developer Roadmap",
              provider: "roadmap.sh",
              url: "https://roadmap.sh/java",
              format: "Skill Guide",
            },
          ],
        },
        {
          skill: "Spring Boot & REST APIs",
          priority: "Essential",
          whyItMatters:
            "Spring Boot is the industry standard framework for enterprise Java backend internships and fresher jobs.",
          estimatedHours: 16,
          learningActivities: [
            "Create a 3-endpoint Spring Boot REST controller with request validation and clean DTOs.",
          ],
          resources: [
            {
              title: "Spring Boot Guides",
              provider: "Spring.io",
              url: "https://spring.io/guides",
              format: "Official Guides",
            },
          ],
        },
        {
          skill: "SQL & Relational Modeling",
          priority: "Essential",
          whyItMatters:
            "Connecting Java services cleanly to PostgreSQL/MySQL with indexed queries is critical.",
          estimatedHours: 12,
          learningActivities: [
            "Design normalized tables and write 10 JOIN and pagination queries.",
          ],
          resources: [
            {
              title: "PostgreSQL Tutorial",
              provider: "PostgreSQL",
              url: "https://www.postgresql.org/docs/current/tutorial.html",
              format: "Official Guide",
            },
          ],
        },
      ],
      projectIdeas: [
        {
          title: "Student Library & Issue Tracker REST API in Spring Boot",
          description:
            "Build CRUD + validation endpoints backed by SQL tables with clean Postman/curl test examples.",
          skillsPracticed: ["Java", "Spring Boot", "SQL", "Git"],
        },
      ],
    },
  },
  {
    match: /product|pm\b|ux|ui|csbs|business\s*systems/i,
    data: {
      coreSkills: [
        {
          skill: "User Research & Problem Framing",
          priority: "Essential",
          whyItMatters:
            "Product teams evaluate interns on how clearly they define user pain points before proposing solutions.",
          estimatedHours: 10,
          learningActivities: [
            "Write a 1-page problem brief for a student campus app identifying user personas and friction.",
          ],
          resources: [
            {
              title: "Product Manager Roadmap",
              provider: "roadmap.sh",
              url: "https://roadmap.sh/product-manager",
              format: "Skill Guide",
            },
          ],
        },
        {
          skill: "Wireframing & Figma Prototyping",
          priority: "Essential",
          whyItMatters:
            "Low-fidelity flows and clickable Figma prototypes turn product ideas into testable specifications.",
          estimatedHours: 14,
          learningActivities: [
            "Create a 4-screen mobile onboarding flow in Figma with consistent spacing and clear CTAs.",
          ],
          resources: [
            {
              title: "UX Design Roadmap",
              provider: "roadmap.sh",
              url: "https://roadmap.sh/ux-design",
              format: "Learning Guide",
            },
          ],
        },
        {
          skill: "SQL & Product Metrics",
          priority: "Essential",
          whyItMatters:
            "Understanding activation, retention, and basic SQL queries helps product interns measure feature impact.",
          estimatedHours: 12,
          learningActivities: [
            "Define 1 North Star metric and 3 guardrail metrics for an educational platform.",
            "Write 10 SQL queries measuring weekly active users and funnel drop-off.",
          ],
          resources: [
            {
              title: "Intro to SQL",
              provider: "Kaggle Learn",
              url: "https://www.kaggle.com/learn",
              format: "Interactive Course",
            },
          ],
        },
        {
          skill: "PRDs & Cross-Functional Communication",
          priority: "Recommended",
          whyItMatters:
            "Writing crisp Product Requirement Documents helps engineering and design align quickly.",
          estimatedHours: 8,
          learningActivities: [
            "Draft a concise PRD with user stories, acceptance criteria, and edge cases.",
          ],
          resources: [
            {
              title: "Product Manager Guide",
              provider: "roadmap.sh",
              url: "https://roadmap.sh/product-manager",
              format: "Reference",
            },
          ],
        },
      ],
      projectIdeas: [
        {
          title: "Product Tear-Down & Onboarding Redesign Case Study",
          description:
            "Audit an existing student tool, define funnel metrics, wireframe 4 improved screens, and document trade-offs.",
          skillsPracticed: ["Product Thinking", "Wireframing", "SQL", "Figma"],
        },
        {
          title: "Feature Prioritization & Mini-PRD Portfolio",
          description:
            "Write a structured PRD comparing 3 candidate features using RICE scoring and user feedback.",
          skillsPracticed: ["Communication", "Product Metrics", "User Research"],
        },
      ],
    },
  },
  {
    match: /frontend|react|web|full.?stack|software|developer|backend|python/i,
    data: {
      coreSkills: [
        {
          skill: "TypeScript",
          priority: "Essential",
          whyItMatters:
            "Static types catch bugs early in React and Node.js codebases and improve maintainability.",
          estimatedHours: 14,
          learningActivities: [
            "Convert 1 JavaScript component and API client to strict TypeScript interfaces.",
          ],
          resources: [
            {
              title: "TypeScript Handbook",
              provider: "TypeScript Docs",
              url: "https://www.typescriptlang.org/docs/",
              format: "Official Docs",
            },
          ],
        },
        {
          skill: "React & Modern UI State",
          priority: "Essential",
          whyItMatters:
            "Component architecture, hooks, and clean form/error states are foundational for web engineering roles.",
          estimatedHours: 16,
          learningActivities: [
            "Build a searchable, filterable list view with loading, empty, and error states.",
          ],
          resources: [
            {
              title: "React Learn Guide",
              provider: "React Docs",
              url: "https://react.dev/learn",
              format: "Official Tutorial",
            },
          ],
        },
        {
          skill: "REST APIs & Node.js / Express",
          priority: "Essential",
          whyItMatters:
            "Understanding HTTP status codes, JSON validation, and backend endpoints bridges frontend and server work.",
          estimatedHours: 15,
          learningActivities: [
            "Build a 3-endpoint Express REST API with input validation and proper 400/404/500 responses.",
          ],
          resources: [
            {
              title: "Full-Stack Curriculum",
              provider: "freeCodeCamp",
              url: "https://www.freecodecamp.org/learn",
              format: "Free Course",
            },
          ],
        },
        {
          skill: "SQL & Relational Databases",
          priority: "Essential",
          whyItMatters:
            "Designing normalized tables and writing clean SQL queries is expected across backend and full-stack teams.",
          estimatedHours: 12,
          learningActivities: [
            "Model a 3-table schema (users, tasks, submissions) and write JOIN queries.",
          ],
          resources: [
            {
              title: "SQL Intro",
              provider: "Kaggle Learn",
              url: "https://www.kaggle.com/learn",
              format: "Interactive Labs",
            },
          ],
        },
        {
          skill: "Git, Testing & Deployment",
          priority: "Recommended",
          whyItMatters:
            "Clean branching, unit tests, and live deployments demonstrate production engineering habits.",
          estimatedHours: 10,
          learningActivities: [
            "Write 5 unit tests for core utility logic and publish your repo with setup docs.",
          ],
          resources: [
            {
              title: "GitHub Skills",
              provider: "GitHub",
              url: "https://skills.github.com/",
              format: "Interactive Labs",
            },
          ],
        },
      ],
      projectIdeas: [
        {
          title: "Task & Study Tracker with REST API",
          description:
            "Build a responsive React + TypeScript frontend backed by validated Express API endpoints and persistent storage.",
          skillsPracticed: ["TypeScript", "React", "REST APIs", "Git"],
        },
        {
          title: "Open-Source Documentation & Bug-Fix Contribution",
          description:
            "Pick a beginner-friendly repository, reproduce an issue locally, add a test case, and open a clean pull request.",
          skillsPracticed: ["Git", "Code Reading", "Testing"],
        },
      ],
    },
  },
];

const DEFAULT_ROLE_DATA: RoleKnowledge = ROLE_BANK[ROLE_BANK.length - 1].data;

function getRoleKnowledge(targetRole: string, branch = ""): RoleKnowledge {
  const roleMatched = ROLE_BANK.find((entry) => entry.match.test(targetRole));
  if (roleMatched) return roleMatched.data;
  if (branch.trim()) {
    const branchMatched = ROLE_BANK.find((entry) => entry.match.test(branch));
    if (branchMatched) return branchMatched.data;
  }
  return DEFAULT_ROLE_DATA;
}

function skillsRoughlyMatch(userSkill: string, targetSkill: string): boolean {
  const u = userSkill.trim().toLowerCase();
  const t = targetSkill.trim().toLowerCase();
  if (!u || !t) return false;
  return u === t || u.includes(t) || t.includes(u);
}

export function buildFallbackSkillGap(
  profile: CareerProfile,
  targetRoleInput: string
): SkillGapAnalysis {
  const role = targetRoleInput.trim() || profile.targetRole || "Entry-Level Tech Role";
  const branchLabel = profile.branch?.trim() || "General Engineering";
  const knowledge = getRoleKnowledge(role, branchLabel);
  const existing = profile.skills.filter((s) => s.trim().length > 0);

  const matchedSkills: SkillGapAnalysis["matchedSkills"] = [];
  const missingSkills: MissingSkillItem[] = [];

  for (const item of knowledge.coreSkills) {
    const userHas = existing.find((s) => skillsRoughlyMatch(s, item.skill));
    if (userHas) {
      matchedSkills.push({
        skill: userHas,
        relevance: `Directly supports ${role} responsibilities in ${branchLabel} related to ${item.skill}.`,
      });
    } else {
      missingSkills.push({
        skill: item.skill,
        priority: item.priority,
        whyItMatters: item.whyItMatters,
        estimatedHours: item.estimatedHours,
        learningActivities: item.learningActivities,
        resources: item.resources,
      });
    }
  }

  for (const u of existing) {
    if (!matchedSkills.some((m) => m.skill.toLowerCase() === u.toLowerCase())) {
      matchedSkills.push({
        skill: u,
        relevance: `Provides transferable technical and problem-solving grounding for ${role}.`,
      });
    }
  }

  if (missingSkills.length === 0) {
    missingSkills.push({
      skill: "Portfolio Case Studies & Technical Interview Practice",
      priority: "Recommended",
      whyItMatters:
        "Even when core technical skills are covered, demonstrating applied projects and clear walkthroughs sets candidates apart.",
      estimatedHours: 12,
      learningActivities: [
        "Document 2 end-to-end projects with architecture notes and measurable outcomes.",
        "Complete 3 timed mock walkthroughs explaining your design choices.",
      ],
      resources: [
        {
          title: "Developer Roadmaps",
          provider: "roadmap.sh",
          url: "https://roadmap.sh/",
          format: "Reference Guide",
        },
      ],
    });
  }

  const recommendedSkills = missingSkills.map((m) => m.skill);
  const relevantCategories = inferRelevantCategories(role, branchLabel, profile.interests);

  const readinessSuggestions = [
    `Align your ${profile.degree} (${branchLabel}) coursework and mini-projects with ${role} expectations by highlighting problem statements and measurable outcomes.`,
    `Prioritize ${missingSkills
      .slice(0, 2)
      .map((m) => m.skill)
      .join(" and ")} first—combining them with your existing skills (${
      existing.slice(0, 3).join(", ") || "academic foundation"
    }) builds stronger internship readiness.`,
    `Prepare a clean 1-page resume and GitHub/portfolio links tailored to ${relevantCategories
      .slice(0, 2)
      .join(" and ")}.`,
    "Check official portals weekly for eligibility requirements, required certifications, and verified application windows.",
  ];

  const nextSteps = [
    `Focus first on ${missingSkills
      .slice(0, 2)
      .map((m) => m.skill)
      .join(" and ")} using the beginner activities listed above.`,
    `Combine your existing strengths (${
      existing.slice(0, 3).join(", ") || "your academic foundation"
    }) into one small, shareable portfolio project for ${role}.`,
    `Follow the 4-hours/day, 30-Day Career Roadmap (120 hours total) and explore verified openings across ${relevantCategories
      .slice(0, 3)
      .join(", ")} on Official Opportunity Portals.`,
  ];

  return {
    targetRole: role,
    branchUsed: branchLabel,
    readinessSummary: `Basic baseline review for ${role} (${profile.educationLevel}, ${profile.degree} in ${branchLabel}): you currently list ${existing.length} skill${
      existing.length === 1 ? "" : "s"
    } (${existing.join(", ") || "none listed yet"}), with ${matchedSkills.length} aligned strength${
      matchedSkills.length === 1 ? "" : "s"
    } and ${missingSkills.length} priority area${
      missingSkills.length === 1 ? "" : "s"
    } to build next.`,
    matchedSkills,
    missingSkills,
    recommendedSkills,
    readinessSuggestions,
    nextSteps,
    relevantCategories,
    recommendedPortals: OFFICIAL_PORTAL_LINKS.map((portal) => ({
      ...portal,
      description: `${portal.description} Explore categories like ${relevantCategories
        .slice(0, 2)
        .join(" & ")}.`,
    })),
    projectIdeas: knowledge.projectIdeas,
    disclaimer:
      "Basic fallback recommendations (not Gemini-generated). Skill preparation improves readiness and does not guarantee employment or interview outcomes.",
    generatedAt: new Date().toISOString(),
    isFallback: true,
    fallbackNotice:
      "Basic fallback skill-gap analysis shown because Gemini AI was temporarily unavailable or rate-limited.",
  };
}

export function buildFallbackRoadmap(
  profile: CareerProfile,
  targetRoleInput: string,
  missingSkills: string[],
  dailyMinutesInput?: number
): CareerRoadmap {
  const role = targetRoleInput.trim() || profile.targetRole || "Entry-Level Tech Role";
  const branchLabel = profile.branch?.trim() || "Engineering & Tech";
  const knowledge = getRoleKnowledge(role, branchLabel);
  const dailyMinutes = Math.max(
    30,
    Math.min(480, Math.round(dailyMinutesInput ?? 240))
  );
  const totalPlannedHours = Math.round(((dailyMinutes * 30) / 60) * 10) / 10;

  const focusQueue =
    missingSkills.length > 0
      ? missingSkills
      : knowledge.coreSkills.map((s) => s.skill);
  const primarySkill = focusQueue[0] ?? "Core Foundations";
  const secondarySkill = focusQueue[1] ?? "Practical Problem Solving";
  const thirdSkill = focusQueue[2] ?? "Applied Project Work";
  const existingSummary = profile.skills.slice(0, 3).join(", ") || "foundational skills";

  const blueprints = getBranchRoadmapBlueprints(branchLabel, role, focusQueue);

  const enrichedDays = blueprints.map((bp) => {
    const recommendedLesson = findRecommendedLessonForTopic(bp.title, branchLabel);
    return {
      day: bp.day,
      title: bp.title,
      action: bp.action,
      measurableOutcome: bp.measurableOutcome,
      estimatedMinutes: dailyMinutes,
      category: bp.category,
      learningObjectives: bp.learningObjectives,
      importantConcepts: bp.importantConcepts,
      practicalExercise: bp.practicalExercise,
      recommendedLesson,
      timeBreakdown: buildDailyTimeBreakdown({
        title: bp.title,
        action: bp.action,
        category: bp.category,
        dailyMinutes,
        role,
        branch: branchLabel,
      }),
    };
  });

  const weeks: RoadmapWeek[] = [
    {
      weekNumber: 1,
      theme: "Fundamentals",
      measurableGoal: `Establish core concepts in ${primarySkill} and ${secondarySkill} tailored to ${branchLabel}.`,
      focusSkills: [primarySkill, secondarySkill, "Core Foundations"],
      days: enrichedDays.filter((d) => d.day >= 1 && d.day <= 7),
    },
    {
      weekNumber: 2,
      theme: "Core Skills",
      measurableGoal: `Apply ${primarySkill}, ${secondarySkill}, and ${thirdSkill} to multi-step ${role} exercises.`,
      focusSkills: [primarySkill, secondarySkill, thirdSkill],
      days: enrichedDays.filter((d) => d.day >= 8 && d.day <= 14),
    },
    {
      weekNumber: 3,
      theme: "Practical Projects",
      measurableGoal: `Complete documented practical work and exercises aligned with ${role} in ${branchLabel}.`,
      focusSkills: [primarySkill, thirdSkill, "Practical Testing"],
      days: enrichedDays.filter((d) => d.day >= 15 && d.day <= 21),
    },
    {
      weekNumber: 4,
      theme: "Portfolio and Career Preparation",
      measurableGoal: `Finalize projects, resume, mock assessments, and Official Portal applications.`,
      focusSkills: ["Portfolio", "Practice Tests", "Official Portals"],
      days: enrichedDays.filter((d) => d.day >= 22 && d.day <= 30),
    },
  ];

  return {
    title: `30-Day ${branchLabel} Roadmap for ${role}`,
    targetRole: role,
    overview: `Structured 4-week, 30-day plan (${formatMinutesAsHoursLabel(
      dailyMinutes
    )}/day · ${totalPlannedHours} total hours) tailored to your ${branchLabel} profile and existing skills (${existingSummary}), complete with Telugu video lessons and practice tests.`,
    dailyMinutes,
    totalDays: 30,
    totalPlannedHours,
    weeks,
    disclaimer:
      "Structured branch-based roadmap (local fallback). Completing lessons, exercises, and practice tests supports readiness and does not guarantee hiring or interview selection.",
    generatedAt: new Date().toISOString(),
    isFallback: true,
    fallbackNotice:
      "Branch-specific 30-day roadmap generated locally (with Telugu lessons and practice exercises) while Gemini AI is unavailable or rate-limited.",
  };
}
