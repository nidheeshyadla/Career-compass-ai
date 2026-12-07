import type {
  BranchVideoCategory,
  RecommendedTeluguLesson,
  TeluguChannel,
  VideoTopicLesson,
} from "../types";

export const TELUGU_CHANNELS: TeluguChannel[] = [
  {
    id: "swaroop-vitb",
    name: "Swaroop Talks / Code With Swaroop",
    handle: "@SwaroopVITB",
    url: "https://www.youtube.com/@SwaroopVITB",
    focus: "Python, DSA, Web Development, Student Roadmaps & Placement Prep in Telugu",
    attributionNote: "Original lessons hosted on YouTube by Swaroop Talks / Code With Swaroop.",
  },
  {
    id: "telugu-web-guru",
    name: "Telugu Web Guru",
    handle: "@teluguwebguru",
    url: "https://www.youtube.com/@teluguwebguru",
    focus: "Java, Python, C, Web Development, SQL & Core Programming in Telugu",
    attributionNote: "Original lessons hosted on YouTube by Telugu Web Guru.",
  },
  {
    id: "ai-syntax-telugu",
    name: "AI Syntax Telugu",
    handle: "@Ai_Syntax",
    url: "https://www.youtube.com/@Ai_Syntax",
    focus: "AI, Machine Learning, Data Science, GenAI & Python Workflows in Telugu",
    attributionNote: "Original lessons hosted on YouTube by AI Syntax Telugu.",
  },
  {
    id: "softwareschool-telugu",
    name: "SoftwareSchool Telugu",
    handle: "@SoftwareSchool",
    url: "https://www.youtube.com/@SoftwareSchool",
    focus: "Full-Stack Web, SQL, Java, Software Engineering & Beginner Coding in Telugu",
    attributionNote: "Original lessons hosted on YouTube by SoftwareSchool Telugu.",
  },
  {
    id: "sundeep-saradhi",
    name: "Sundeep Saradhi",
    handle: "@SundeepSaradhi",
    url: "https://www.youtube.com/@SundeepSaradhi",
    focus: "Python, Data Structures, DBMS, Operating Systems & Computer Networks in Telugu",
    attributionNote: "Original lectures hosted on YouTube by Sundeep Saradhi Kanthety.",
  },
];

export const VERIFIED_YOUTUBE_SOURCES = {
  sundeepPythonBeginner: "https://youtu.be/9hVzEKZQyMU",
  sundeepPythonProgramsPlaylist:
    "https://www.youtube.com/playlist?list=PLLOxZwkBK52BC-U5nWzUm6dBsFIFRtQuO",
  sundeepDsaCPlaylist:
    "https://www.youtube.com/watch?v=DFpWCl_49i0&list=PLLOxZwkBK52Akgqf4oSWPOQO9ROWS_9rc",
  sundeepDsaPythonPlaylist:
    "https://www.youtube.com/playlist?list=PLLOxZwkBK52Apt7hZ--6D5q1QY6uQ6vgt",
  sundeepDbmsPlaylist:
    "https://www.youtube.com/playlist?list=PLLOxZwkBK52B6FqMOu6FfU4_5Id2cBStN",
  sundeepOsVideo: "https://www.youtube.com/watch?v=EenJX1OT-WU",
  sundeepCnPlaylist:
    "https://www.youtube.com/playlist?list=PLLOxZwkBK52CIfeg1YISebeYu2Cfc_6Pl",
};

function channelById(id: string): TeluguChannel {
  return TELUGU_CHANNELS.find((c) => c.id === id) ?? TELUGU_CHANNELS[0];
}

export function buildChannelSearchUrl(channelUrl: string, query: string): string {
  const cleanBase = channelUrl.replace(/\/+$/, "");
  return `${cleanBase}/search?query=${encodeURIComponent(query)}`;
}

export function buildYouTubeTeluguSearchUrl(topic: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(
    `${topic} tutorial in telugu`
  )}`;
}

export function toSafeYouTubeEmbedUrl(rawUrl?: string): string | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  try {
    const url = new URL(rawUrl.trim());
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    const videoIdPattern = /^[a-zA-Z0-9_-]{6,20}$/;
    const playlistIdPattern = /^[a-zA-Z0-9_-]{10,48}$/;

    if (host === "youtu.be") {
      const id = url.pathname.replace(/^\/+/, "").split("/")[0];
      if (id && videoIdPattern.test(id)) {
        const list = url.searchParams.get("list");
        return list && playlistIdPattern.test(list)
          ? `https://www.youtube-nocookie.com/embed/${id}?list=${encodeURIComponent(list)}`
          : `https://www.youtube-nocookie.com/embed/${id}`;
      }
      return null;
    }

    if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
      if (url.pathname === "/watch") {
        const v = url.searchParams.get("v");
        const list = url.searchParams.get("list");
        if (v && videoIdPattern.test(v)) {
          return list && playlistIdPattern.test(list)
            ? `https://www.youtube-nocookie.com/embed/${v}?list=${encodeURIComponent(list)}`
            : `https://www.youtube-nocookie.com/embed/${v}`;
        }
      }
      if (url.pathname === "/playlist") {
        const list = url.searchParams.get("list");
        if (list && playlistIdPattern.test(list)) {
          return `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(
            list
          )}`;
        }
      }
      if (url.pathname.startsWith("/embed/")) {
        const rest = url.pathname.slice("/embed/".length);
        const list = url.searchParams.get("list");
        if (rest === "videoseries" && list && playlistIdPattern.test(list)) {
          return `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(
            list
          )}`;
        }
        const vid = rest.split("/")[0];
        if (vid && videoIdPattern.test(vid)) {
          return `https://www.youtube-nocookie.com/embed/${vid}`;
        }
      }
    }
    return null;
  } catch {
    return null;
  }
}

interface LessonDraft {
  id: string;
  categoryId: string;
  topic: string;
  summary: string;
  learningObjectives: string[];
  importantConcepts: string[];
  practicalExercise: string;
  channelId?: string;
  verifiedVideoUrl?: string;
  verifiedPlaylistUrl?: string;
  searchTerm?: string;
  hasVerifiedTeluguVideo: boolean;
  availabilityNote?: string;
}

function makeLesson(draft: LessonDraft): VideoTopicLesson {
  const ch = draft.channelId ? channelById(draft.channelId) : undefined;
  const searchQuery = draft.searchTerm ?? draft.topic;
  const youtubeSearchUrl = ch
    ? buildChannelSearchUrl(ch.url, searchQuery)
    : buildYouTubeTeluguSearchUrl(searchQuery);

  let defaultNote = "";
  if (!draft.hasVerifiedTeluguVideo) {
    defaultNote =
      "No recommended Telugu video added yet for this core engineering topic. Search Telugu lectures on YouTube or attach a verified YouTube link below.";
  } else if (draft.verifiedVideoUrl || draft.verifiedPlaylistUrl) {
    defaultNote = `Verified ${ch?.name ?? "YouTube"} Telugu lesson/playlist ready to watch embedded or on YouTube.`;
  } else if (ch) {
    defaultNote = `Recommended on ${ch.name} (${ch.handle}). Open channel search on YouTube or paste a specific video link to embed inline.`;
  }

  return {
    id: draft.id,
    categoryId: draft.categoryId,
    topic: draft.topic,
    summary: draft.summary,
    learningObjectives: draft.learningObjectives,
    importantConcepts: draft.importantConcepts,
    practicalExercise: draft.practicalExercise,
    channelId: ch?.id,
    channelName: ch?.name,
    channelUrl: ch?.url,
    verifiedVideoUrl: draft.verifiedVideoUrl,
    verifiedPlaylistUrl: draft.verifiedPlaylistUrl,
    youtubeSearchUrl,
    hasVerifiedTeluguVideo: draft.hasVerifiedTeluguVideo,
    availabilityNote: draft.availabilityNote ?? defaultNote,
  };
}

export const BRANCH_VIDEO_CATEGORIES: BranchVideoCategory[] = [
  {
    id: "ai-ml",
    codeLabel: "A",
    title: "AI & Machine Learning",
    matchedBranches: ["Artificial Intelligence and Machine Learning (AI & ML)", "AI & ML"],
    description:
      "Python foundations, math for AI, statistical thinking, Machine Learning algorithms, Deep Learning, Generative AI, and applied AI projects.",
    topics: [
      makeLesson({
        id: "aiml-python",
        categoryId: "ai-ml",
        topic: "Python programming",
        summary: "Core Python syntax, data structures, functions, and clean problem solving in Telugu.",
        learningObjectives: [
          "Write variables, loops, conditionals, and functions cleanly in Python.",
          "Manipulate lists, tuples, dictionaries, and sets for AI data preparation.",
        ],
        importantConcepts: [
          "Data types and type casting",
          "Loops & list comprehensions",
          "Functions and modular imports",
          "Dictionaries & file handling",
        ],
        practicalExercise:
          "Write a Python script that reads student quiz scores into a dictionary and computes top scorers and average marks.",
        channelId: "sundeep-saradhi",
        verifiedVideoUrl: VERIFIED_YOUTUBE_SOURCES.sundeepPythonBeginner,
        verifiedPlaylistUrl: VERIFIED_YOUTUBE_SOURCES.sundeepPythonProgramsPlaylist,
        hasVerifiedTeluguVideo: true,
      }),
      makeLesson({
        id: "aiml-math",
        categoryId: "ai-ml",
        topic: "Mathematics for AI",
        summary: "Vectors, matrices, dot products, eigenvalues, and gradients explained for ML models.",
        learningObjectives: [
          "Understand vectors, matrices, matrix multiplication, and norms.",
          "Connect partial derivatives and gradients to optimization.",
        ],
        importantConcepts: [
          "Vectors & dot products",
          "Matrix transpose & rank",
          "Derivatives & chain rule",
          "Gradient descent intuition",
        ],
        practicalExercise:
          "Compute vector dot product, L2 norm, and one manual gradient descent step on f(x) = (x - 3)^2 in Python.",
        channelId: "ai-syntax-telugu",
        searchTerm: "Mathematics Linear Algebra AI Machine Learning Telugu",
        hasVerifiedTeluguVideo: true,
      }),
      makeLesson({
        id: "aiml-stats",
        categoryId: "ai-ml",
        topic: "Statistics",
        summary: "Descriptive statistics, probability distributions, hypothesis testing, and variance.",
        learningObjectives: [
          "Compute mean, median, variance, and standard deviation cleanly.",
          "Interpret normal distributions, p-values, and train-test variance.",
        ],
        importantConcepts: [
          "Central tendency & dispersion",
          "Conditional probability & Bayes rule",
          "Correlation vs causation",
          "Confidence intervals",
        ],
        practicalExercise:
          "Calculate mean, median, variance, and Pearson correlation on a 10-row sample study dataset.",
        channelId: "ai-syntax-telugu",
        searchTerm: "Statistics Probability Machine Learning",
        hasVerifiedTeluguVideo: true,
      }),
      makeLesson({
        id: "aiml-ml",
        categoryId: "ai-ml",
        topic: "Machine Learning",
        summary: "Supervised and unsupervised learning, regression, classification, and evaluation metrics.",
        learningObjectives: [
          "Distinguish regression, classification, and clustering tasks.",
          "Evaluate models with MSE, accuracy, precision, recall, and F1.",
        ],
        importantConcepts: [
          "Train / validation / test split",
          "Bias-variance trade-off",
          "Linear & logistic regression",
          "Decision trees & random forests",
        ],
        practicalExercise:
          "Train a Scikit-Learn logistic regression classifier on sample placement data and print a confusion matrix.",
        channelId: "ai-syntax-telugu",
        searchTerm: "Machine Learning",
        hasVerifiedTeluguVideo: true,
      }),
      makeLesson({
        id: "aiml-dl",
        categoryId: "ai-ml",
        topic: "Deep Learning",
        summary: "Multi-layer architectures, activation functions, loss minimization, and regularization.",
        learningObjectives: [
          "Explain forward pass, activation functions (ReLU/Sigmoid), and backpropagation.",
          "Recognize overfitting and apply dropout or early stopping.",
        ],
        importantConcepts: [
          "Perceptron to deep MLP",
          "Activation & loss functions",
          "Backpropagation & optimizers",
          "CNNs & sequence models overview",
        ],
        practicalExercise:
          "Implement a 2-layer forward pass with ReLU in NumPy and trace shape dimensions step by step.",
        channelId: "ai-syntax-telugu",
        searchTerm: "Deep Learning",
        hasVerifiedTeluguVideo: true,
      }),
      makeLesson({
        id: "aiml-nn",
        categoryId: "ai-ml",
        topic: "Neural Networks",
        summary: "Weights, biases, perceptrons, gradient updates, and tensor flow in neural architectures.",
        learningObjectives: [
          "Trace how weights and biases transform input features across layers.",
          "Debug vanishing gradients and learning-rate choices.",
        ],
        importantConcepts: [
          "Weighted sums & bias terms",
          "Softmax & cross-entropy loss",
          "Batch normalization",
          "Adam vs SGD optimizers",
        ],
        practicalExercise:
          "Build and test an XOR gate solver using a small neural network or NumPy weight updates.",
        channelId: "ai-syntax-telugu",
        searchTerm: "Neural Networks",
        hasVerifiedTeluguVideo: true,
      }),
      makeLesson({
        id: "aiml-genai",
        categoryId: "ai-ml",
        topic: "Generative AI",
        summary: "Transformers, attention, LLM prompting, embeddings, and RAG fundamentals.",
        learningObjectives: [
          "Explain tokenization, context windows, and self-attention at a high level.",
          "Design structured prompts and basic retrieval-augmented workflows.",
        ],
        importantConcepts: [
          "Tokens & embeddings",
          "Transformer attention mechanism",
          "Prompt engineering & JSON outputs",
          "Retrieval-Augmented Generation (RAG)",
        ],
        practicalExercise:
          "Write a clean prompt template producing deterministic JSON summaries from unstructured student notes.",
        channelId: "ai-syntax-telugu",
        searchTerm: "Generative AI LLM",
        hasVerifiedTeluguVideo: true,
      }),
      makeLesson({
        id: "aiml-projects",
        categoryId: "ai-ml",
        topic: "AI projects",
        summary: "End-to-end project scoping, dataset hygiene, error analysis, and portfolio READMEs.",
        learningObjectives: [
          "Structure a reproducible AI repository with clear problem, data, and metrics.",
          "Document failure cases and latency/accuracy trade-offs honestly.",
        ],
        importantConcepts: [
          "Baseline before complexity",
          "Reproducible train scripts",
          "Model card & README",
          "API endpoint packaging",
        ],
        practicalExercise:
          "Package a trained ML classifier inside a small REST endpoint with README and sample curl checks.",
        channelId: "swaroop-vitb",
        searchTerm: "AI ML project Python",
        hasVerifiedTeluguVideo: true,
      }),
    ],
  },
  {
    id: "ai-ds",
    codeLabel: "B",
    title: "AI & Data Science",
    matchedBranches: [
      "Artificial Intelligence and Data Science (AI & DS)",
      "Data Science",
      "AI & DS",
    ],
    description:
      "Python, SQL querying, Statistics, Data Analysis, Pandas & NumPy, Data Visualization, Machine Learning, and portfolio Data Science projects.",
    topics: [
      makeLesson({
        id: "aids-python",
        categoryId: "ai-ds",
        topic: "Python",
        summary: "Beginner-friendly Python programming for data science scripts and automation.",
        learningObjectives: [
          "Write Python functions, loops, and file I/O for CSV processing.",
          "Avoid common mutability and type bugs while transforming data.",
        ],
        importantConcepts: [
          "Core syntax & data structures",
          "Functions & lambdas",
          "CSV reading & exception handling",
          "Virtual environments",
        ],
        practicalExercise:
          "Parse a raw CSV string into cleaned records filtering invalid or blank entries in Python.",
        channelId: "sundeep-saradhi",
        verifiedVideoUrl: VERIFIED_YOUTUBE_SOURCES.sundeepPythonBeginner,
        verifiedPlaylistUrl: VERIFIED_YOUTUBE_SOURCES.sundeepPythonProgramsPlaylist,
        hasVerifiedTeluguVideo: true,
      }),
      makeLesson({
        id: "aids-sql",
        categoryId: "ai-ds",
        topic: "SQL",
        summary: "Relational databases, SELECT queries, JOINs, GROUP BY aggregations, and subqueries.",
        learningObjectives: [
          "Write multi-table INNER and LEFT JOIN queries confidently.",
          "Aggregate business KPIs using GROUP BY, HAVING, and window functions.",
        ],
        importantConcepts: [
          "Primary & foreign keys",
          "JOIN types & filtering",
          "Aggregations (SUM, AVG, COUNT)",
          "Window functions (RANK, ROW_NUMBER)",
        ],
        practicalExercise:
          "Write 5 SQL queries calculating monthly category revenue and top 3 customers per region.",
        channelId: "sundeep-saradhi",
        verifiedPlaylistUrl: VERIFIED_YOUTUBE_SOURCES.sundeepDbmsPlaylist,
        hasVerifiedTeluguVideo: true,
      }),
      makeLesson({
        id: "aids-stats",
        categoryId: "ai-ds",
        topic: "Statistics",
        summary: "Statistical inference, distributions, sampling bias, and A/B test interpretation.",
        learningObjectives: [
          "Identify skewed data and select median vs mean appropriately.",
          "Formulate null and alternative hypotheses for product metrics.",
        ],
        importantConcepts: [
          "Variance & IQR outliers",
          "Normal distribution & Z-scores",
          "Hypothesis testing & p-values",
          "Sampling bias",
        ],
        practicalExercise:
          "Compare two campaign conversion samples using mean, standard deviation, and lift percentage.",
        channelId: "ai-syntax-telugu",
        searchTerm: "Statistics Data Science",
        hasVerifiedTeluguVideo: true,
      }),
      makeLesson({
        id: "aids-analysis",
        categoryId: "ai-ds",
        topic: "Data Analysis",
        summary: "Exploratory Data Analysis (EDA), cleaning messy tables, and asking business questions.",
        learningObjectives: [
          "Formulate crisp analytical questions before touching raw spreadsheets.",
          "Handle missing values, duplicate rows, and inconsistent date formats.",
        ],
        importantConcepts: [
          "Data profiling checklist",
          "Missing value strategies",
          "Cohort & funnel thinking",
          "Insight storytelling",
        ],
        practicalExercise:
          "Perform an EDA audit on an order CSV listing 3 data quality issues and 3 actionable takeaways.",
        channelId: "ai-syntax-telugu",
        searchTerm: "Data Analysis EDA",
        hasVerifiedTeluguVideo: true,
      }),
      makeLesson({
        id: "aids-pandas",
        categoryId: "ai-ds",
        topic: "Pandas and NumPy",
        summary: "Vectorized arrays, DataFrame indexing, groupby summaries, and merging tables.",
        learningObjectives: [
          "Perform vectorized arithmetic in NumPy instead of slow Python loops.",
          "Filter, group, pivot, and merge DataFrames with Pandas.",
        ],
        importantConcepts: [
          "ndarray broadcasting & slicing",
          "DataFrame loc vs iloc",
          "groupby & agg pipelines",
          "merge / concat joins",
        ],
        practicalExercise:
          "Load a sample dataset with Pandas, impute missing numbers with group medians, and export a summary table.",
        channelId: "ai-syntax-telugu",
        searchTerm: "Pandas NumPy",
        hasVerifiedTeluguVideo: true,
      }),
      makeLesson({
        id: "aids-viz",
        categoryId: "ai-ds",
        topic: "Data Visualization",
        summary: "Choosing clear charts, avoiding misleading axes, and building stakeholder dashboards.",
        learningObjectives: [
          "Select bar, line, scatter, or box plots based on variable types.",
          "Design clean, accessible charts with explicit units and annotations.",
        ],
        importantConcepts: [
          "Chart selection matrix",
          "Matplotlib & Seaborn basics",
          "Power BI / Tableau KPI cards",
          "Visual hierarchy & color contrast",
        ],
        practicalExercise:
          "Create 3 complementary plots (trend line, category bar, distribution) explaining a dataset clearly.",
        channelId: "swaroop-vitb",
        searchTerm: "Data Visualization Power BI Python",
        hasVerifiedTeluguVideo: true,
      }),
      makeLesson({
        id: "aids-ml",
        categoryId: "ai-ds",
        topic: "Machine Learning",
        summary: "Predictive modeling pipelines, cross-validation, and feature importance for analysts.",
        learningObjectives: [
          "Build clean preprocessing + model pipelines without data leakage.",
          "Interpret feature coefficients and tree importances.",
        ],
        importantConcepts: [
          "Feature scaling & encoding",
          "Cross-validation",
          "Regression vs classification metrics",
          "Model interpretability",
        ],
        practicalExercise:
          "Train a churn prediction baseline and rank the top 3 features driving predictions.",
        channelId: "ai-syntax-telugu",
        searchTerm: "Machine Learning",
        hasVerifiedTeluguVideo: true,
      }),
      makeLesson({
        id: "aids-projects",
        categoryId: "ai-ds",
        topic: "Data Science projects",
        summary: "Building end-to-end portfolio notebooks and business insight case studies.",
        learningObjectives: [
          "Connect SQL extraction, Python cleaning, and visualization in one story.",
          "Present findings in a crisp 3-bullet executive summary.",
        ],
        importantConcepts: [
          "Problem framing",
          "Reproducible notebooks",
          "Metric validation",
          "Portfolio storytelling",
        ],
        practicalExercise:
          "Draft a 1-page project case study summarizing problem, dataset, SQL/Pandas steps, and key insights.",
        channelId: "swaroop-vitb",
        searchTerm: "Data Science project",
        hasVerifiedTeluguVideo: true,
      }),
    ],
  },
  {
    id: "ece-aiec",
    codeLabel: "C",
    title: "AI & EC / Electronics & Communication",
    matchedBranches: [
      "Artificial Intelligence and Electronics & Communication (AI & EC)",
      "Electronics and Communication Engineering (ECE)",
      "AI & EC",
      "ECE",
    ],
    description:
      "Electronics fundamentals, Digital electronics, Signals & systems, Communication systems, Microcontrollers, Embedded systems, and Edge AI.",
    topics: [
      makeLesson({
        id: "ece-fundamentals",
        categoryId: "ece-aiec",
        topic: "Electronics fundamentals",
        summary: "Ohm's law, diodes, BJTs, MOSFETs, op-amps, and practical circuit biasing.",
        learningObjectives: [
          "Analyze resistor networks, voltage dividers, and op-amp gain stages.",
          "Understand diode rectification and transistor switching behavior.",
        ],
        importantConcepts: [
          "KVL, KCL & Thevenin equivalents",
          "PN junction & Zener regulation",
          "BJT & MOSFET switching",
          "Inverting & non-inverting op-amps",
        ],
        practicalExercise:
          "Calculate component values for a 5V->3.3V voltage divider and verify current dissipation limits.",
        hasVerifiedTeluguVideo: false,
      }),
      makeLesson({
        id: "ece-digital",
        categoryId: "ece-aiec",
        topic: "Digital electronics",
        summary: "Boolean algebra, K-maps, combinational adders/muxes, flip-flops, and FSM design.",
        learningObjectives: [
          "Minimize 4-variable Boolean expressions with Karnaugh maps.",
          "Design synchronous counters and Moore/Mealy state machines.",
        ],
        importantConcepts: [
          "Logic gates & De Morgan laws",
          "Multiplexers & decoders",
          "D/JK flip-flops & setup/hold timing",
          "Finite State Machines",
        ],
        practicalExercise:
          "Draw the state transition table and Boolean next-state equations for a 2-bit sequence detector.",
        hasVerifiedTeluguVideo: false,
      }),
      makeLesson({
        id: "ece-signals",
        categoryId: "ece-aiec",
        topic: "Signals and systems",
        summary: "Continuous & discrete signals, LTI convolution, Fourier & Laplace/Z transforms.",
        learningObjectives: [
          "Test systems for linearity, time-invariance, causality, and stability.",
          "Interpret frequency spectra and simple low-pass filtering.",
        ],
        importantConcepts: [
          "LTI system impulse response",
          "Sampling theorem (Nyquist rate)",
          "Fourier Transform magnitude/phase",
          "Poles, zeros & stability",
        ],
        practicalExercise:
          "Determine the minimum Nyquist sampling rate for a signal with highest frequency component 4.5 kHz.",
        hasVerifiedTeluguVideo: false,
      }),
      makeLesson({
        id: "ece-comm",
        categoryId: "ece-aiec",
        topic: "Communication systems",
        summary: "AM/FM modulation, PCM, SNR, bit error rate, and digital modulation (ASK/PSK/QAM).",
        learningObjectives: [
          "Compare bandwidth and power efficiency across AM, FM, and digital schemes.",
          "Relate SNR and channel bandwidth via Shannon-Hartley capacity.",
        ],
        importantConcepts: [
          "Modulation index & bandwidth",
          "Quantization & PCM encoding",
          "BPSK / QPSK constellations",
          "Link budget & SNR",
        ],
        practicalExercise:
          "Compute channel capacity C = B * log2(1 + SNR) for a 10 kHz channel with SNR = 31.",
        hasVerifiedTeluguVideo: false,
      }),
      makeLesson({
        id: "ece-mcu",
        categoryId: "ece-aiec",
        topic: "Microcontrollers",
        summary: "MCU architecture, GPIO registers, timers, PWM, interrupts, and ADC interfacing.",
        learningObjectives: [
          "Configure GPIO direction, pull-ups, and bitwise register masks in C.",
          "Compare polling vs interrupt-driven peripheral handling.",
        ],
        importantConcepts: [
          "Memory-mapped I/O & bitwise ops",
          "Timers & PWM duty cycle",
          "Interrupt Service Routines (ISR)",
          "10-bit / 12-bit ADC resolution",
        ],
        practicalExercise:
          "Write C bitwise expressions to set bit 3, clear bit 5, and toggle bit 1 of an 8-bit control register.",
        channelId: "telugu-web-guru",
        searchTerm: "C programming bitwise operators",
        hasVerifiedTeluguVideo: true,
      }),
      makeLesson({
        id: "ece-embedded",
        categoryId: "ece-aiec",
        topic: "Embedded systems",
        summary: "Embedded C firmware structure, UART/I2C/SPI serial buses, and real-time constraints.",
        learningObjectives: [
          "Compare UART, SPI, and I2C wiring, clock lines, and throughput trade-offs.",
          "Write non-blocking state-machine loops avoiding busy-wait delays.",
        ],
        importantConcepts: [
          "Volatile keyword & memory layout",
          "UART baud rate & framing",
          "I2C addressing & pull-up resistors",
          "RTOS tasks & watchdog timers",
        ],
        practicalExercise:
          "Trace a sensor packet parser in C handling header byte validation and checksum verification.",
        hasVerifiedTeluguVideo: false,
      }),
      makeLesson({
        id: "ece-aiedge",
        categoryId: "ece-aiec",
        topic: "AI applications in electronics",
        summary: "Edge AI, TinyML quantization, predictive sensor anomaly detection, and DSP + ML.",
        learningObjectives: [
          "Extract time/frequency features from accelerometer or audio signals.",
          "Understand int8 quantization for running tiny neural nets on MCUs.",
        ],
        importantConcepts: [
          "Sensor feature extraction (FFT/RMS)",
          "Model quantization (FP32 to INT8)",
          "TinyML RAM/Flash budgets",
          "Real-time inference latency",
        ],
        practicalExercise:
          "Implement a moving-average filter and threshold anomaly detector in Python on synthetic vibration data.",
        channelId: "ai-syntax-telugu",
        searchTerm: "Edge AI TinyML Python",
        hasVerifiedTeluguVideo: true,
      }),
    ],
  },
  {
    id: "cse-it",
    codeLabel: "D",
    title: "CSE / IT / Software Engineering",
    matchedBranches: [
      "Computer Science Engineering (CSE)",
      "Information Technology (IT)",
      "Computer Science and Business Systems (CSBS)",
      "CSE",
      "IT",
      "CSBS",
    ],
    description:
      "C, Java, Python, Data Structures & Algorithms, DBMS & SQL, Operating Systems, Computer Networks, Web Development, and Software Engineering.",
    topics: [
      makeLesson({
        id: "cse-c",
        categoryId: "cse-it",
        topic: "C programming",
        summary: "Pointers, arrays, functions, structures, and dynamic memory management in C.",
        learningObjectives: [
          "Trace pointer arithmetic and pass-by-reference cleanly.",
          "Manage arrays, strings, structs, and malloc/free without leaks.",
        ],
        importantConcepts: [
          "Pointers & memory addresses",
          "Arrays & null-terminated strings",
          "Structs & unions",
          "Dynamic memory (malloc/calloc/free)",
        ],
        practicalExercise:
          "Write a C function reversing an integer array in-place using two pointers.",
        channelId: "telugu-web-guru",
        searchTerm: "C programming",
        hasVerifiedTeluguVideo: true,
      }),
      makeLesson({
        id: "cse-java",
        categoryId: "cse-it",
        topic: "Java",
        summary: "OOP principles, Collections Framework, exception handling, and modern Java backend prep.",
        learningObjectives: [
          "Apply encapsulation, inheritance, polymorphism, and interfaces.",
          "Select ArrayList, HashMap, or HashSet based on lookup complexity.",
        ],
        importantConcepts: [
          "Classes, interfaces & abstract classes",
          "JVM, heap vs stack memory",
          "Collections (List, Set, Map)",
          "Exception handling & Streams",
        ],
        practicalExercise:
          "Model a StudentCourseRegistry using a HashMap and ArrayList with clean lookup methods.",
        channelId: "telugu-web-guru",
        searchTerm: "Java full course",
        hasVerifiedTeluguVideo: true,
      }),
      makeLesson({
        id: "cse-python",
        categoryId: "cse-it",
        topic: "Python",
        summary: "Python programming foundations, built-in collections, OOP, and clean scripting.",
        learningObjectives: [
          "Write readable Python code with functions, comprehensions, and modules.",
          "Debug runtime errors and work with JSON/CSV files cleanly.",
        ],
        importantConcepts: [
          "Lists, tuples, sets, dicts",
          "Comprehensions & generators",
          "OOP classes in Python",
          "Standard library modules",
        ],
        practicalExercise:
          "Write a Python word-frequency counter ignoring punctuation and sorting top 5 words.",
        channelId: "sundeep-saradhi",
        verifiedVideoUrl: VERIFIED_YOUTUBE_SOURCES.sundeepPythonBeginner,
        verifiedPlaylistUrl: VERIFIED_YOUTUBE_SOURCES.sundeepPythonProgramsPlaylist,
        hasVerifiedTeluguVideo: true,
      }),
      makeLesson({
        id: "cse-dsa",
        categoryId: "cse-it",
        topic: "Data Structures and Algorithms",
        summary: "Time/space complexity, arrays, linked lists, stacks, queues, trees, graphs, and DP.",
        learningObjectives: [
          "Analyze Big-O time and space complexity for loops and recursion.",
          "Apply two-pointers, hashing, BFS/DFS, and binary search to coding problems.",
        ],
        importantConcepts: [
          "Asymptotic complexity (Big-O)",
          "Linked lists, stacks & queues",
          "Trees, BSTs & heaps",
          "Sorting, binary search & graphs",
        ],
        practicalExercise:
          "Implement Two Sum in O(n) using a hash map and Binary Search on a sorted array in O(log n).",
        channelId: "sundeep-saradhi",
        verifiedVideoUrl: VERIFIED_YOUTUBE_SOURCES.sundeepDsaCPlaylist,
        verifiedPlaylistUrl: VERIFIED_YOUTUBE_SOURCES.sundeepDsaPythonPlaylist,
        hasVerifiedTeluguVideo: true,
      }),
      makeLesson({
        id: "cse-dbms",
        categoryId: "cse-it",
        topic: "DBMS and SQL",
        summary: "ER modeling, normalization (1NF-BCNF), transactions (ACID), indexing, and SQL queries.",
        learningObjectives: [
          "Normalize tables up to 3NF/BCNF to eliminate update anomalies.",
          "Write joins, aggregations, and explain ACID transaction properties.",
        ],
        importantConcepts: [
          "Keys & relational schemas",
          "1NF, 2NF, 3NF, BCNF",
          "ACID properties & locks",
          "B-Tree indexing & SQL joins",
        ],
        practicalExercise:
          "Design a 3-table library schema and write a SQL query finding overdue books per member.",
        channelId: "sundeep-saradhi",
        verifiedPlaylistUrl: VERIFIED_YOUTUBE_SOURCES.sundeepDbmsPlaylist,
        hasVerifiedTeluguVideo: true,
      }),
      makeLesson({
        id: "cse-os",
        categoryId: "cse-it",
        topic: "Operating Systems",
        summary: "Processes, threads, CPU scheduling, deadlocks, semaphores, and virtual memory paging.",
        learningObjectives: [
          "Compare processes vs threads and trace FCFS/SJF/Round-Robin scheduling.",
          "Explain deadlock conditions, page faults, and thrashing.",
        ],
        importantConcepts: [
          "Process states & context switch",
          "Mutexes, semaphores & deadlocks",
          "Paging, TLB & virtual memory",
          "CPU scheduling metrics",
        ],
        practicalExercise:
          "Compute average waiting time for 4 processes under Round-Robin (quantum = 2 ms).",
        channelId: "sundeep-saradhi",
        verifiedVideoUrl: VERIFIED_YOUTUBE_SOURCES.sundeepOsVideo,
        hasVerifiedTeluguVideo: true,
      }),
      makeLesson({
        id: "cse-cn",
        categoryId: "cse-it",
        topic: "Computer Networks",
        summary: "OSI & TCP/IP layers, IPv4 subnetting, TCP vs UDP, DNS, HTTP/HTTPS, and routing.",
        learningObjectives: [
          "Trace an HTTPS request from DNS resolution through TCP 3-way handshake.",
          "Perform CIDR subnet calculations and compare TCP vs UDP.",
        ],
        importantConcepts: [
          "OSI 7 layers & encapsulation",
          "IPv4 CIDR & subnet masks",
          "TCP congestion & flow control",
          "DNS, HTTP status codes & TLS",
        ],
        practicalExercise:
          "Determine network address, broadcast address, and usable host count for 192.168.10.0/26.",
        channelId: "sundeep-saradhi",
        verifiedPlaylistUrl: VERIFIED_YOUTUBE_SOURCES.sundeepCnPlaylist,
        hasVerifiedTeluguVideo: true,
      }),
      makeLesson({
        id: "cse-web",
        categoryId: "cse-it",
        topic: "Web Development",
        summary: "Semantic HTML, responsive CSS, modern JavaScript/TypeScript, React, and REST APIs.",
        learningObjectives: [
          "Build accessible, responsive UI layouts with semantic HTML and Flexbox/Grid.",
          "Fetch REST API data cleanly with loading, empty, and error states.",
        ],
        importantConcepts: [
          "DOM events & async fetch",
          "React state, props & hooks",
          "HTTP methods & REST status codes",
          "CORS & input validation",
        ],
        practicalExercise:
          "Build a searchable task filter component in React/JS with clean empty-state messaging.",
        channelId: "softwareschool-telugu",
        searchTerm: "Web Development React JavaScript",
        hasVerifiedTeluguVideo: true,
      }),
      makeLesson({
        id: "cse-se",
        categoryId: "cse-it",
        topic: "Software Engineering",
        summary: "SDLC, Agile workflows, Git branching, unit testing, code reviews, and clean architecture.",
        learningObjectives: [
          "Use feature branches, meaningful commits, and pull requests cleanly.",
          "Write testable modular functions separating UI, domain logic, and API calls.",
        ],
        importantConcepts: [
          "Git workflow & merge conflict resolution",
          "Unit vs integration testing",
          "SOLID & separation of concerns",
          "CI checks & bug triage",
        ],
        practicalExercise:
          "Write 3 unit test assertions covering happy path and edge cases for a validation helper.",
        channelId: "swaroop-vitb",
        searchTerm: "Git GitHub Software Engineering",
        hasVerifiedTeluguVideo: true,
      }),
    ],
  },
  {
    id: "eee",
    codeLabel: "E",
    title: "Electrical & Electronics (EEE)",
    matchedBranches: ["Electrical and Electronics Engineering (EEE)", "EEE"],
    description:
      "Electrical circuits, Electrical machines, Power systems, Control systems, Power electronics, and Electrical measurements.",
    topics: [
      makeLesson({
        id: "eee-circuits",
        categoryId: "eee",
        topic: "Electrical circuits",
        summary: "DC/AC theorems, phasors, resonance, three-phase star/delta networks, and transients.",
        learningObjectives: [
          "Apply nodal, mesh, Thevenin, and superposition theorems to circuits.",
          "Analyze RLC series/parallel resonance and power factor correction.",
        ],
        importantConcepts: [
          "KCL/KVL & Thevenin/Norton",
          "Phasor impedance & reactive power",
          "Star-Delta 3-phase relations",
          "RC/RL first-order transients",
        ],
        practicalExercise:
          "Calculate real power, reactive power, and power factor for Z = 8 + j6 ohms at 230 V RMS.",
        hasVerifiedTeluguVideo: false,
      }),
      makeLesson({
        id: "eee-machines",
        categoryId: "eee",
        topic: "Electrical machines",
        summary: "Transformers, DC motors/generators, 3-phase induction motors, and synchronous machines.",
        learningObjectives: [
          "Draw transformer equivalent circuits and compute voltage regulation & efficiency.",
          "Analyze induction motor slip, torque-speed curve, and starting methods.",
        ],
        importantConcepts: [
          "Transformer core vs copper losses",
          "Back EMF & DC motor speed control",
          "Induction motor slip & rotor power",
          "Synchronous V-curves",
        ],
        practicalExercise:
          "Compute slip and rotor frequency for a 4-pole, 50 Hz induction motor running at 1440 RPM.",
        hasVerifiedTeluguVideo: false,
      }),
      makeLesson({
        id: "eee-power-systems",
        categoryId: "eee",
        topic: "Power systems",
        summary: "Transmission line parameters, per-unit calculations, load flow, faults, and protection.",
        learningObjectives: [
          "Convert single-line impedances into a common per-unit base cleanly.",
          "Distinguish symmetrical vs unsymmetrical faults and relay coordination.",
        ],
        importantConcepts: [
          "Per-unit system normalization",
          "Ferranti effect & skin effect",
          "Load flow bus types (PQ, PV, Slack)",
          "Circuit breakers & overcurrent relays",
        ],
        practicalExercise:
          "Convert a 10% transformer reactance on 20 MVA base to a new 50 MVA common system base.",
        hasVerifiedTeluguVideo: false,
      }),
      makeLesson({
        id: "eee-control",
        categoryId: "eee",
        topic: "Control systems",
        summary: "Transfer functions, block diagrams, time-domain specs, Routh-Hurwitz, Bode & PID.",
        learningObjectives: [
          "Determine system stability using Routh-Hurwitz and pole locations.",
          "Explain proportional, integral, and derivative effects on step response.",
        ],
        importantConcepts: [
          "Open-loop vs closed-loop sensitivity",
          "Damping ratio & overshoot",
          "Routh-Hurwitz & root locus",
          "PID tuning trade-offs",
        ],
        practicalExercise:
          "Find steady-state error to a unit step input for G(s) = 4 / (s(s + 2)) in unity feedback.",
        hasVerifiedTeluguVideo: false,
      }),
      makeLesson({
        id: "eee-power-elec",
        categoryId: "eee",
        topic: "Power electronics",
        summary: "Controlled rectifiers, DC-DC buck/boost converters, PWM inverters, and switching losses.",
        learningObjectives: [
          "Derive ideal output voltage ratios for Buck and Boost DC-DC converters.",
          "Compare MOSFET, IGBT, and SCR switching characteristics.",
        ],
        importantConcepts: [
          "Single-phase controlled rectifiers",
          "Buck/Boost duty-cycle equations",
          "Sinusoidal PWM modulation",
          "Snubber & thermal dissipation",
        ],
        practicalExercise:
          "Calculate output voltage and inductor ripple ratio for a 24V Buck converter at 37.5% duty cycle.",
        hasVerifiedTeluguVideo: false,
      }),
      makeLesson({
        id: "eee-measurements",
        categoryId: "eee",
        topic: "Electrical measurements",
        summary: "Bridges, CT/PT instrument transformers, wattmeters, digital multimeters, and error bounds.",
        learningObjectives: [
          "Compute two-wattmeter readings for balanced three-phase inductive loads.",
          "Quantify percentage limiting error and bridge balance conditions.",
        ],
        importantConcepts: [
          "Wheatstone & AC bridges",
          "Two-wattmeter power method",
          "CT/PT ratio & phase errors",
          "Oscilloscope probes & sampling",
        ],
        practicalExercise:
          "Compute total 3-phase power and power factor when W1 = 1200 W and W2 = 400 W.",
        hasVerifiedTeluguVideo: false,
      }),
    ],
  },
  {
    id: "mechanical",
    codeLabel: "F",
    title: "Mechanical Engineering",
    matchedBranches: ["Mechanical Engineering", "Mechanical"],
    description:
      "Engineering mechanics, Thermodynamics, Fluid mechanics, Manufacturing, CAD & design, and Robotics & automation.",
    topics: [
      makeLesson({
        id: "mech-mechanics",
        categoryId: "mechanical",
        topic: "Engineering mechanics",
        summary: "Free-body diagrams, equilibrium, friction, trusses, kinematics, and moment of inertia.",
        learningObjectives: [
          "Draw accurate free-body diagrams and solve reaction forces.",
          "Compute centroids, area moments of inertia, and projectile/rigid kinetics.",
        ],
        importantConcepts: [
          "Static equilibrium equations",
          "Truss method of joints",
          "Dry Coulomb friction",
          "Parallel-axis theorem",
        ],
        practicalExercise:
          "Find support reactions at A and B for a 6 m simply supported beam carrying a 12 kN point load at 2 m from A.",
        hasVerifiedTeluguVideo: false,
      }),
      makeLesson({
        id: "mech-thermo",
        categoryId: "mechanical",
        topic: "Thermodynamics",
        summary: "Laws of thermodynamics, ideal gases, entropy, Carnot/Otto/Rankine cycles, and heat.",
        learningObjectives: [
          "Apply the First Law to closed systems and steady-flow nozzles/turbines.",
          "Calculate Carnot efficiency and compare Otto vs Diesel thermal cycles.",
        ],
        importantConcepts: [
          "Enthalpy, entropy & reversibility",
          "First & Second Laws",
          "Carnot & Rankine cycles",
          "Conduction, convection & radiation",
        ],
        practicalExercise:
          "Calculate maximum theoretical efficiency of a heat engine operating between 600 K and 300 K.",
        hasVerifiedTeluguVideo: false,
      }),
      makeLesson({
        id: "mech-fluid",
        categoryId: "mechanical",
        topic: "Fluid mechanics",
        summary: "Hydrostatics, continuity, Bernoulli equation, Reynolds number, and pipe head losses.",
        learningObjectives: [
          "Apply continuity and Bernoulli's equation between two pipe cross-sections.",
          "Distinguish laminar vs turbulent pipe flow using Reynolds number.",
        ],
        importantConcepts: [
          "Viscosity & pressure head",
          "Continuity equation",
          "Bernoulli & Venturimeter flow",
          "Darcy-Weisbach friction loss",
        ],
        practicalExercise:
          "Find downstream flow velocity if pipe diameter halves from 100 mm to 50 mm under steady incompressible flow.",
        hasVerifiedTeluguVideo: false,
      }),
      makeLesson({
        id: "mech-manufacturing",
        categoryId: "mechanical",
        topic: "Manufacturing",
        summary: "Casting, metal forming, machining (turning/milling), welding, and CNC fundamentals.",
        learningObjectives: [
          "Select suitable casting, forming, or machining processes by tolerance & batch size.",
          "Calculate cutting speed, feed rate, and material removal rate cleanly.",
        ],
        importantConcepts: [
          "Sand/die casting defects",
          "Merchant force & tool life (Taylor)",
          "Welding metallurgy & HAZ",
          "CNC G-code/M-code basics",
        ],
        practicalExercise:
          "Compute spindle RPM required for a 40 mm diameter shaft turned at a cutting speed of 62.8 m/min.",
        hasVerifiedTeluguVideo: false,
      }),
      makeLesson({
        id: "mech-cad",
        categoryId: "mechanical",
        topic: "CAD and design",
        summary: "Parametric 3D modeling, orthographic views, fits & tolerances (GD&T), and factor of safety.",
        learningObjectives: [
          "Specify clearance, transition, and interference fits cleanly.",
          "Apply factor-of-safety checks against tensile yield strength.",
        ],
        importantConcepts: [
          "First vs third angle projection",
          "Shaft/hole basis limits & fits",
          "GD&T flatness, concentricity",
          "Stress concentration & safety factor",
        ],
        practicalExercise:
          "Select shaft diameter for a pure axial 25 kN load using yield strength 250 MPa and factor of safety 2.5.",
        hasVerifiedTeluguVideo: false,
      }),
      makeLesson({
        id: "mech-robotics",
        categoryId: "mechanical",
        topic: "Robotics and automation",
        summary: "Degrees of freedom, actuators, gear trains, forward kinematics, and industrial PLCs.",
        learningObjectives: [
          "Calculate planar mechanism degrees of freedom and gear-train speed ratios.",
          "Connect mechanical actuators with closed-loop position sensors.",
        ],
        importantConcepts: [
          "Grubler DOF criterion",
          "Gear ratios & torque multiplication",
          "Forward kinematics basics",
          "Pneumatic/servo actuation",
        ],
        practicalExercise:
          "Determine output torque of a 20:80 spur gear stage driven by a 2 Nm motor at 90% efficiency.",
        hasVerifiedTeluguVideo: false,
      }),
    ],
  },
  {
    id: "civil",
    codeLabel: "G",
    title: "Civil Engineering",
    matchedBranches: ["Civil Engineering", "Civil"],
    description:
      "Structural engineering, Surveying, Building materials, Concrete technology, Geotechnical engineering, and Transportation engineering.",
    topics: [
      makeLesson({
        id: "civil-structural",
        categoryId: "civil",
        topic: "Structural engineering",
        summary: "Shear force & bending moment diagrams, RCC beam concepts, deflections, and truss stability.",
        learningObjectives: [
          "Calculate maximum bending moment and shear force for beams under UDL/point loads.",
          "Identify determinacy and load transfer paths in slabs, beams, and columns.",
        ],
        importantConcepts: [
          "SFD & BMD construction rules",
          "Singly vs doubly reinforced sections",
          "Column slenderness & buckling",
          "Limit state design safety factors",
        ],
        practicalExercise:
          "Calculate maximum bending moment wL^2/8 for a 5 m simply supported beam carrying a 16 kN/m UDL.",
        hasVerifiedTeluguVideo: false,
      }),
      makeLesson({
        id: "civil-surveying",
        categoryId: "civil",
        topic: "Surveying",
        summary: "Chain/compass bearings, dumpy leveling, contours, total station coordinates, and curves.",
        learningObjectives: [
          "Reduce leveling staff readings using Height of Instrument and Rise-Fall methods.",
          "Convert Whole Circle Bearings (WCB) and Quadrantal Bearings accurately.",
        ],
        importantConcepts: [
          "Reduced Level (RL) checks",
          "Back sight, fore sight & turning points",
          "Contour interval interpretation",
          "Total station & GPS traverse",
        ],
        practicalExercise:
          "Given Benchmark RL = 100.000 m, Back Sight = 1.450 m, Fore Sight = 2.120 m, compute the next RL.",
        hasVerifiedTeluguVideo: false,
      }),
      makeLesson({
        id: "civil-materials",
        categoryId: "civil",
        topic: "Building materials",
        summary: "Cement hydration, bricks, aggregates, timber, structural steel, and durability testing.",
        learningObjectives: [
          "Explain Bogue's compounds in Ordinary Portland Cement and setting times.",
          "Compare field tests for brick water absorption and compressive strength.",
        ],
        importantConcepts: [
          "OPC grades & initial/final setting",
          "Aggregate grading & bulking of sand",
          "Brick crushing & efflorescence tests",
          "Fe415 / Fe500D rebar ductility",
        ],
        practicalExercise:
          "Calculate percentage water absorption of a brick whose dry weight is 3.0 kg and wet weight is 3.45 kg.",
        hasVerifiedTeluguVideo: false,
      }),
      makeLesson({
        id: "civil-concrete",
        categoryId: "civil",
        topic: "Concrete technology",
        summary: "Water-cement ratio, workability (slump test), curing, mix proportions, and NDT.",
        learningObjectives: [
          "Relate Abrams' water-cement ratio law to concrete compressive strength.",
          "Estimate dry material volumes for nominal M20 (1:1.5:3) concrete mixes.",
        ],
        importantConcepts: [
          "Water-cement ratio & segregation",
          "Slump & compaction factor tests",
          "Admixtures & 28-day curing curve",
          "Rebound hammer & UPV basics",
        ],
        practicalExercise:
          "Estimate cement bag count needed for 1 cubic meter of M20 concrete assuming 1.54 dry volume factor.",
        hasVerifiedTeluguVideo: false,
      }),
      makeLesson({
        id: "civil-geotech",
        categoryId: "civil",
        topic: "Geotechnical engineering",
        summary: "Phase relations, Atterberg limits, compaction, permeability, consolidation, and bearing capacity.",
        learningObjectives: [
          "Compute void ratio, porosity, degree of saturation, and dry unit weight.",
          "Distinguish shallow isolated footings vs deep pile foundations.",
        ],
        importantConcepts: [
          "Void ratio & water content",
          "Proctor OMC & maximum dry density",
          "Darcy's law & seepage",
          "Terzaghi bearing capacity",
        ],
        practicalExercise:
          "Calculate porosity n from void ratio e = 0.60 using n = e / (1 + e).",
        hasVerifiedTeluguVideo: false,
      }),
      makeLesson({
        id: "civil-transport",
        categoryId: "civil",
        topic: "Transportation engineering",
        summary: "Geometric highway design, stopping sight distance, superelevation, and flexible pavements.",
        learningObjectives: [
          "Compute Stopping Sight Distance (SSD) from design speed and reaction time.",
          "Explain flexible vs rigid pavement layer load distribution.",
        ],
        importantConcepts: [
          "SSD & overtaking sight distance",
          "Superelevation & friction limits",
          "CBR pavement thickness design",
          "Bitumen penetration & Marshall tests",
        ],
        practicalExercise:
          "Calculate lag distance for a vehicle moving at 20 m/s with driver reaction time 2.5 seconds.",
        hasVerifiedTeluguVideo: false,
      }),
    ],
  },
  {
    id: "cyber-security",
    codeLabel: "H",
    title: "Cyber Security",
    matchedBranches: ["Cyber Security"],
    description:
      "Networking fundamentals, Linux administration, Computer security concepts, Ethical defensive principles, Cryptography fundamentals, and Secure programming.",
    topics: [
      makeLesson({
        id: "cyber-networking",
        categoryId: "cyber-security",
        topic: "Networking fundamentals",
        summary: "Packet headers, TCP/UDP ports, DNS/DHCP, firewalls, NAT, and packet inspection.",
        learningObjectives: [
          "Identify well-known service ports (22, 53, 80, 443) and firewall rules.",
          "Trace ARP, DNS, and TLS handshakes in packet captures.",
        ],
        importantConcepts: [
          "TCP/IP packet encapsulation",
          "Subnets, gateways & NAT",
          "Stateful vs stateless firewalls",
          "DNS security & HTTP headers",
        ],
        practicalExercise:
          "Write a defensive firewall rule table blocking public port 22 while allowing 443 and internal SSH.",
        channelId: "sundeep-saradhi",
        verifiedPlaylistUrl: VERIFIED_YOUTUBE_SOURCES.sundeepCnPlaylist,
        hasVerifiedTeluguVideo: true,
      }),
      makeLesson({
        id: "cyber-linux",
        categoryId: "cyber-security",
        topic: "Linux",
        summary: "Linux filesystem permissions, user groups, process inspection, SSH keys, and log triage.",
        learningObjectives: [
          "Interpret chmod numeric permissions (755, 640, 600) and ownership.",
          "Inspect active ports, logs, and systemd services safely.",
        ],
        importantConcepts: [
          "rwx permissions & sticky bits",
          "grep/awk log filtering",
          "ss / netstat listening sockets",
          "Least-privilege sudo configuration",
        ],
        practicalExercise:
          "Translate chmod 640 and chmod 750 into owner/group/other permissions and explain use cases.",
        channelId: "sundeep-saradhi",
        verifiedVideoUrl: VERIFIED_YOUTUBE_SOURCES.sundeepOsVideo,
        searchTerm: "Linux Operating Systems",
        hasVerifiedTeluguVideo: true,
      }),
      makeLesson({
        id: "cyber-concepts",
        categoryId: "cyber-security",
        topic: "Computer security concepts",
        summary: "CIA triad, threat modeling, authentication vs authorization, RBAC, and defense in depth.",
        learningObjectives: [
          "Classify incidents against Confidentiality, Integrity, and Availability.",
          "Identify trust boundaries in a simple web + database diagram.",
        ],
        importantConcepts: [
          "CIA Triad & AAA framework",
          "STRIDE threat modeling",
          "Session cookies vs JWT risks",
          "Least privilege & zero trust",
        ],
        practicalExercise:
          "Map 3 realistic threats (credential stuffing, IDOR, CSRF) to concrete technical mitigations.",
        channelId: "swaroop-vitb",
        searchTerm: "Cyber Security",
        hasVerifiedTeluguVideo: true,
      }),
      makeLesson({
        id: "cyber-ethical",
        categoryId: "cyber-security",
        topic: "Ethical security principles",
        summary: "Authorized scope rules, responsible disclosure, vulnerability triage, and SOC hygiene.",
        learningObjectives: [
          "Distinguish authorized defensive assessment from unauthorized access.",
          "Document reproducible bug reports with severity, impact, and remediation.",
        ],
        importantConcepts: [
          "Written authorization & scope",
          "CVSS severity scoring",
          "Responsible disclosure etiquette",
          "Incident response lifecycle",
        ],
        practicalExercise:
          "Draft a clean vulnerability finding note describing an insecure S3/CORS misconfiguration and fix.",
        hasVerifiedTeluguVideo: false,
      }),
      makeLesson({
        id: "cyber-crypto",
        categoryId: "cyber-security",
        topic: "Cryptography fundamentals",
        summary: "Symmetric AES, asymmetric RSA/ECDH, SHA-256 hashing, password salting, and TLS certificates.",
        learningObjectives: [
          "Distinguish encryption (reversible) from cryptographic hashing (one-way).",
          "Explain why password storage needs per-user salts + slow KDFs (Argon2/bcrypt).",
        ],
        importantConcepts: [
          "AES-GCM vs RSA/ECDSA roles",
          "SHA-256 collision resistance",
          "Salted password hashing",
          "PKI & X.509 certificate chains",
        ],
        practicalExercise:
          "Diagram how TLS combines asymmetric key exchange with fast symmetric session encryption.",
        hasVerifiedTeluguVideo: false,
      }),
      makeLesson({
        id: "cyber-secure-prog",
        categoryId: "cyber-security",
        topic: "Secure programming",
        summary: "Parameterized SQL queries, XSS output encoding, CSRF defenses, and secrets hygiene.",
        learningObjectives: [
          "Eliminate SQL injection using bound parameters / prepared statements.",
          "Prevent DOM/stored XSS via escaping and safe framework bindings.",
        ],
        importantConcepts: [
          "OWASP Top 10 overview",
          "Parameterized queries vs concatenation",
          "CSP, HttpOnly & SameSite cookies",
          "Environment secrets hygiene",
        ],
        practicalExercise:
          "Refactor an unsafe string-concatenated SQL login check into a parameterized query with validation.",
        channelId: "sundeep-saradhi",
        verifiedVideoUrl: VERIFIED_YOUTUBE_SOURCES.sundeepPythonBeginner,
        searchTerm: "Python programming",
        hasVerifiedTeluguVideo: true,
      }),
    ],
  },
  {
    id: "robotics-iot",
    codeLabel: "I",
    title: "Cybernetics, Robotics and IoT",
    matchedBranches: [
      "Cybernetics",
      "Internet of Things (IoT)",
      "Robotics and Automation",
      "IoT",
      "Robotics",
    ],
    description:
      "Sensors, Embedded programming, Microcontrollers, Control systems, Robotics kinematics, and IoT cloud telemetry.",
    topics: [
      makeLesson({
        id: "iot-sensors",
        categoryId: "robotics-iot",
        topic: "Sensors",
        summary: "Analog vs digital sensors, ultrasonic/IMU/temperature transducers, noise filtering, and calibration.",
        learningObjectives: [
          "Convert raw ADC counts into physical units using sensor sensitivity.",
          "Apply moving-average or low-pass filtering to smooth noisy readings.",
        ],
        importantConcepts: [
          "Accuracy vs precision vs resolution",
          "Voltage/current signal conditioning",
          "IMU gyro drift & calibration",
          "Moving-average noise reduction",
        ],
        practicalExercise:
          "Write a Python function converting 12-bit ADC readings (0–4095 at 3.3 V) into temperature at 10 mV/°C.",
        hasVerifiedTeluguVideo: false,
      }),
      makeLesson({
        id: "iot-embedded-prog",
        categoryId: "robotics-iot",
        topic: "Embedded programming",
        summary: "Deterministic C/C++ and Python hardware control loops, bitwise flags, and watchdog safety.",
        learningObjectives: [
          "Write non-blocking timer loops with millis()-style state transitions.",
          "Structure ring buffers for reliable serial packet reception.",
        ],
        importantConcepts: [
          "Bitwise register manipulation",
          "State machines & debouncing",
          "Ring buffers & checksums",
          "Memory footprint constraints",
        ],
        practicalExercise:
          "Implement a button debouncer state machine in C/Python rejecting glitches shorter than 50 ms.",
        channelId: "telugu-web-guru",
        searchTerm: "C programming",
        hasVerifiedTeluguVideo: true,
      }),
      makeLesson({
        id: "iot-mcu",
        categoryId: "robotics-iot",
        topic: "Microcontrollers",
        summary: "ESP32, Arduino, STM32 GPIO/PWM/ADC/I2C/SPI interfaces and low-power sleep modes.",
        learningObjectives: [
          "Choose UART, SPI, or I2C depending on speed, pins, and wire length.",
          "Calculate battery life reduction using deep-sleep duty cycling.",
        ],
        importantConcepts: [
          "GPIO pull-up/pull-down",
          "PWM servo/motor duty control",
          "I2C multi-slave bus",
          "Deep sleep power budgeting",
        ],
        practicalExercise:
          "Compute average current draw if an IoT node draws 80 mA active for 6 s/min and 0.1 mA sleeping.",
        hasVerifiedTeluguVideo: false,
      }),
      makeLesson({
        id: "iot-control",
        categoryId: "robotics-iot",
        topic: "Control systems",
        summary: "Feedback loops, error dynamics, PID controllers, tuning heuristics, and actuator saturation.",
        learningObjectives: [
          "Implement discrete PID math (P, I, D terms) with anti-windup clamping.",
          "Diagnose overshoot vs slow rise time while tuning gains.",
        ],
        importantConcepts: [
          "Setpoint, plant & sensor feedback",
          "Proportional, integral, derivative gains",
          "Integral windup clamping",
          "Stability margins",
        ],
        practicalExercise:
          "Simulate 10 discrete steps of a proportional controller moving a position variable toward setpoint 100.",
        hasVerifiedTeluguVideo: false,
      }),
      makeLesson({
        id: "iot-robotics",
        categoryId: "robotics-iot",
        topic: "Robotics",
        summary: "2D transforms, differential-drive odometry, inverse kinematics, path planning, and ROS topics.",
        learningObjectives: [
          "Compute end-effector coordinates for a 2-link planar robotic arm.",
          "Explain differential-drive wheel speeds for straight vs turning motion.",
        ],
        importantConcepts: [
          "Rotation matrices & frames",
          "Forward vs inverse kinematics",
          "PID line/trajectory tracking",
          "ROS2 pub/sub node architecture",
        ],
        practicalExercise:
          "Calculate (x, y) end-effector coordinates for L1 = 1 m at 30° and L2 = 1 m at relative 30°.",
        channelId: "sundeep-saradhi",
        verifiedVideoUrl: VERIFIED_YOUTUBE_SOURCES.sundeepPythonBeginner,
        searchTerm: "Python programming",
        hasVerifiedTeluguVideo: true,
      }),
      makeLesson({
        id: "iot-dev",
        categoryId: "robotics-iot",
        topic: "IoT development",
        summary: "MQTT pub/sub brokers, CoAP/HTTP payloads, JSON telemetry schemas, and OTA/security.",
        learningObjectives: [
          "Compare MQTT QoS 0, 1, and 2 delivery semantics and topic wildcards.",
          "Design compact JSON telemetry payloads with timestamps and retry backoff.",
        ],
        importantConcepts: [
          "MQTT broker, topics & QoS",
          "TLS device authentication",
          "Store-and-forward offline buffering",
          "Edge vs cloud processing",
        ],
        practicalExercise:
          "Design an MQTT topic hierarchy and JSON schema for a 3-room campus air-quality monitor.",
        channelId: "softwareschool-telugu",
        searchTerm: "REST API Python JSON",
        hasVerifiedTeluguVideo: true,
      }),
    ],
  },
];

export function getVideoCategoryIdForBranch(branch: string): string {
  const b = branch.trim().toLowerCase();
  if (!b) return "cse-it";
  if (b.includes("ai & ml") || b.includes("machine learning")) return "ai-ml";
  if (b.includes("ai & ds") || b.includes("data science")) return "ai-ds";
  if (b.includes("ai & ec") || b.includes("electronics")) return "ece-aiec";
  if (b.includes("eee") || b.includes("electrical")) return "eee";
  if (b.includes("mechanical")) return "mechanical";
  if (b.includes("civil")) return "civil";
  if (b.includes("cyber security")) return "cyber-security";
  if (b.includes("cybernetics") || b.includes("iot") || b.includes("robotics")) {
    return "robotics-iot";
  }
  if (b.includes("cse") || b.includes("computer") || b.includes("information technology") || b.includes("it")) {
    return "cse-it";
  }
  return "cse-it";
}

export function getVideoCategoryForBranch(branch: string): BranchVideoCategory {
  const id = getVideoCategoryIdForBranch(branch);
  return BRANCH_VIDEO_CATEGORIES.find((c) => c.id === id) ?? BRANCH_VIDEO_CATEGORIES[3];
}

export function findRecommendedLessonForTopic(
  topicOrTitle: string,
  branch: string
): RecommendedTeluguLesson {
  const primaryCategory = getVideoCategoryForBranch(branch);
  const query = topicOrTitle.trim().toLowerCase();

  // First check matched branch category, then fall back across all categories
  const allTopics = [
    ...primaryCategory.topics,
    ...BRANCH_VIDEO_CATEGORIES.filter((c) => c.id !== primaryCategory.id).flatMap((c) => c.topics),
  ];

  let best: VideoTopicLesson | undefined;
  let bestScore = 0;

  const keywords = query.split(/[^a-z0-9]+/).filter((w) => w.length >= 2);
  for (const lesson of allTopics) {
    const hay = `${lesson.topic} ${lesson.summary} ${lesson.importantConcepts.join(" ")}`.toLowerCase();
    let score = 0;
    if (query.includes(lesson.topic.toLowerCase()) || lesson.topic.toLowerCase().includes(query)) {
      score += 10;
    }
    for (const kw of keywords) {
      if (hay.includes(kw)) score += 2;
    }
    if (lesson.categoryId === primaryCategory.id) {
      score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = lesson;
    }
  }

  const chosen = best ?? primaryCategory.topics[0];
  return {
    channelId: chosen.channelId,
    channelName: chosen.channelName ?? "YouTube Telugu Search",
    channelUrl: chosen.channelUrl ?? "https://www.youtube.com/",
    lessonTitle: chosen.topic,
    searchUrl: chosen.youtubeSearchUrl,
    verifiedVideoUrl: chosen.verifiedVideoUrl,
    verifiedPlaylistUrl: chosen.verifiedPlaylistUrl,
    hasVerifiedLink: chosen.hasVerifiedTeluguVideo,
    availabilityNote: chosen.availabilityNote,
  };
}

export interface BranchDayBlueprint {
  day: number;
  title: string;
  category: string;
  action: string;
  measurableOutcome: string;
  learningObjectives: string[];
  importantConcepts: string[];
  practicalExercise: string;
}

const BRANCH_TOPIC_SEQUENCES: Record<string, string[]> = {
  "ai-ml": [
    "Python introduction",
    "Python variables and data types",
    "Python control flow and loops",
    "Python functions and data structures",
    "NumPy arrays and vector operations",
    "Mathematics for AI: linear algebra & vectors",
    "Week 1 Revision & Python Assessment",
    "Statistics and probability for AI",
    "Pandas data cleaning and exploration",
    "Data visualization for ML insights",
    "Machine Learning fundamentals & splits",
    "Linear and logistic regression",
    "Decision trees and ensemble models",
    "Week 2 Revision & ML Assessment",
    "Model evaluation, precision, recall & tuning",
    "Neural Networks foundations & perceptrons",
    "Deep Learning architectures & backprop",
    "Intro to CNNs & Computer Vision basics",
    "Intro to NLP & text embeddings",
    "Generative AI & prompt engineering",
    "Week 3 Mini-Project Validation",
    "End-to-End AI Project: Data & Baseline",
    "End-to-End AI Project: Model Improvement",
    "Model packaging & GitHub documentation",
    "AI & ML resume bullet optimization",
    "ML technical interview Q&A drill",
    "Timed AI coding & concept drill",
    "Explore AI/ML internships on official portals",
    "Application notes & eligibility checks",
    "30-Day AI & ML Review & Assessment",
  ],
  "ai-ds": [
    "Python introduction for Data Science",
    "Python lists, dictionaries & CSV handling",
    "NumPy numerical computing",
    "Pandas DataFrames & filtering",
    "Pandas groupby, merging & cleaning",
    "Statistics: mean, variance & distributions",
    "Week 1 Revision & Python/Pandas Quiz",
    "SQL fundamentals: SELECT, WHERE, ORDER BY",
    "SQL JOINs & multi-table queries",
    "SQL GROUP BY, HAVING & window functions",
    "Exploratory Data Analysis (EDA) workflow",
    "Data Visualization principles & charts",
    "Dashboard KPI design & storytelling",
    "Week 2 Revision & SQL/EDA Quiz",
    "Probability & hypothesis testing (A/B)",
    "Feature engineering for tabular data",
    "Supervised Machine Learning regression",
    "Classification models & ROC/F1 metrics",
    "Data Science Project #1: SQL + Pandas EDA",
    "Data Science Project #1: Visual Story",
    "Week 3 Project Audit & Cleanup",
    "Data Science Project #2: Predictive Baseline",
    "Documenting findings & GitHub portfolio",
    "Case-study & metric-sense interview prep",
    "SQL & Data Analyst timed drill",
    "Resume tailoring for Data roles",
    "Behavioral STAR story preparation",
    "Explore Data internships on NCS & AICTE",
    "Application checklist & portfolio check",
    "30-Day Data Science Final Assessment",
  ],
  "ece-aiec": [
    "Electronics fundamentals: KVL, KCL & diodes",
    "Transistors (BJT & MOSFET) biasing & switching",
    "Op-Amp circuits & signal conditioning",
    "Digital electronics: Boolean algebra & K-maps",
    "Combinational logic: adders, mux & decoders",
    "Sequential logic: flip-flops, counters & FSM",
    "Week 1 Revision & Electronics Assessment",
    "Signals and systems: LTI & sampling",
    "Fourier & frequency-domain filtering",
    "Communication systems: AM, FM & modulation",
    "Digital communication: PCM, SNR & BER",
    "C programming pointers & bitwise ops",
    "Microcontroller architecture, GPIO & timers",
    "Week 2 Revision & Signals/MCU Assessment",
    "Embedded systems: interrupts & ADC",
    "Serial protocols: UART, I2C & SPI",
    "Edge signal processing in Python",
    "AI applications in electronics (TinyML)",
    "Hardware/Embedded mini-project scoping",
    "Sensor interface & firmware implementation",
    "Week 3 Pinout & Timing Verification",
    "Edge AI anomaly filter prototype",
    "Schematics & GitHub technical README",
    "ECE core + embedded interview Q&A",
    "Digital & circuit numerical drill",
    "Resume tailoring for ECE / AI&EC roles",
    "Behavioral & lab project storytelling",
    "Explore ECE & IoT internships on AICTE/NCS",
    "Verify eligibility & portal applications",
    "30-Day ECE / AI&EC Final Assessment",
  ],
  "cse-it": [
    "C & programming problem-solving foundations",
    "Python / Java syntax & core data types",
    "Functions, recursion & clean code modularity",
    "Object-Oriented Programming (OOP) concepts",
    "Git version control & GitHub workflow",
    "Time & space complexity (Big-O analysis)",
    "Week 1 Revision & Foundations Quiz",
    "DSA: Arrays, strings & two-pointer patterns",
    "DSA: Hash maps, stacks & queues",
    "DSA: Linked lists, trees & recursion",
    "DSA: Binary search, sorting & graphs",
    "DBMS & ER modeling + normalization",
    "SQL queries: JOINs, aggregations & indexes",
    "Week 2 Revision & DSA/SQL Assessment",
    "Operating Systems: processes & scheduling",
    "Operating Systems: deadlocks & virtual memory",
    "Computer Networks: OSI, TCP/IP & DNS",
    "Web Development: semantic HTML & responsive CSS",
    "Web Development: JavaScript/TypeScript & DOM",
    "React components, hooks & REST API state",
    "Week 3 Software Engineering & Testing",
    "Full-Stack Project #1: Backend REST API",
    "Full-Stack Project #1: Frontend Integration",
    "Project polish, unit tests & README",
    "System basics & CS core interview Q&A",
    "Timed DSA coding challenge practice",
    "Resume bullet impact & portfolio audit",
    "Explore Software internships on NCS & AICTE",
    "Application tracking & tailored prep notes",
    "30-Day CSE / IT Final Assessment",
  ],
  eee: [
    "Electrical circuits: KVL, KCL & network theorems",
    "AC phasors, impedance & power factor",
    "Three-phase Star/Delta & transients",
    "Transformers: equivalent circuit & efficiency",
    "DC machines: EMF, torque & speed control",
    "Induction & synchronous machines",
    "Week 1 Revision & Circuits/Machines Quiz",
    "Power systems: generation & per-unit model",
    "Transmission lines & load flow basics",
    "Fault analysis & switchgear protection",
    "Control systems: block diagrams & transfer fn",
    "Time-domain response & Routh stability",
    "Frequency response (Bode) & PID control",
    "Week 2 Revision & Power/Control Quiz",
    "Power electronics: diodes, SCR & rectifiers",
    "DC-DC Buck & Boost converters",
    "PWM inverters & motor drives",
    "Electrical measurements & bridges",
    "Two-wattmeter method & CT/PT instruments",
    "PLC ladder logic & industrial automation",
    "Week 3 Simulation & Calculation Audit",
    "Project: Buck converter / Solar MPPT analysis",
    "Project: Fault & protection study documentation",
    "Core EEE interview numerical Q&A",
    "Power & control problem-solving drill",
    "Resume tailoring for EEE & Automation roles",
    "Behavioral & academic lab storytelling",
    "Explore EEE internships on AICTE & NCS",
    "Verify PSU / graduate portal eligibility",
    "30-Day EEE Final Assessment",
  ],
  mechanical: [
    "Engineering mechanics: vectors & free-body diagrams",
    "Static equilibrium, trusses & friction",
    "Kinematics, kinetics & moment of inertia",
    "Strength of materials: stress, strain & beams",
    "Thermodynamics: First Law & steady flow",
    "Thermodynamics: Second Law, entropy & cycles",
    "Week 1 Revision & Mechanics/Thermo Quiz",
    "Heat transfer: conduction, convection & radiation",
    "Fluid mechanics: hydrostatics & continuity",
    "Bernoulli equation & pipe flow losses",
    "Manufacturing: casting & metal forming",
    "Machining processes, cutting tools & CNC",
    "Welding, joining & quality inspection",
    "Week 2 Revision & Fluid/Mfg Assessment",
    "Engineering drawing & orthographic projection",
    "CAD and design: parametric modeling",
    "Limits, fits & GD&T tolerances",
    "Machine design: shafts, gears & safety factor",
    "Robotics and automation: DOF & actuators",
    "Industrial automation & mechatronics basics",
    "Week 3 CAD & Stress Portfolio Review",
    "Design Project #1: Bracket CAD & hand stress",
    "Design Project #2: Thermal / gear calculator",
    "Engineering portfolio PDF & documentation",
    "Core Mechanical technical interview Q&A",
    "Timed Thermo & Mechanics numerical drill",
    "Resume polish for Mechanical & Design roles",
    "Explore Mechanical internships on AICTE/NCS",
    "Application notes & eligibility check",
    "30-Day Mechanical Final Assessment",
  ],
  civil: [
    "Engineering mechanics & structural equilibrium",
    "Structural engineering: SFD & BMD basics",
    "RCC beams, slabs & IS safety factors",
    "Surveying: linear measurement & compass bearings",
    "Leveling, RL checks & contouring",
    "Total station & highway curve basics",
    "Week 1 Revision & Structures/Surveying Quiz",
    "Building materials: OPC cement & hydration",
    "Bricks, aggregates & structural steel grades",
    "Concrete technology: W/C ratio & workability",
    "Concrete mix proportions & curing tests",
    "Geotechnical: phase relations & classification",
    "Soil compaction, permeability & bearing capacity",
    "Week 2 Revision & Concrete/Geotech Quiz",
    "Shallow vs deep foundations",
    "Transportation engineering: sight distances",
    "Superelevation & pavement design basics",
    "AutoCAD drafting: floor plans & layers",
    "Quantity estimation & Bar Bending Schedule",
    "Project scheduling & Excel BOQ workflows",
    "Week 3 Drawing & Estimation Check",
    "Civil Project #1: G+1 plan & load assumptions",
    "Civil Project #1: Excel BOQ & BBS report",
    "Site safety & quality checklist documentation",
    "Core Civil interview numerical Q&A",
    "Timed Surveying & Concrete calculation drill",
    "Resume tailoring for Civil & Site roles",
    "Explore Civil internships on NCS & AICTE",
    "Verify graduate engineer eligibility criteria",
    "30-Day Civil Final Assessment",
  ],
  "cyber-security": [
    "Networking fundamentals: OSI & TCP/IP",
    "IPv4 subnetting, NAT & routing basics",
    "DNS, HTTP/HTTPS & TLS handshake flow",
    "Linux filesystem, users & chmod permissions",
    "Linux CLI, grep log parsing & processes",
    "Python scripting for security automation",
    "Week 1 Revision & Networking/Linux Quiz",
    "Computer security concepts: CIA triad & AAA",
    "Authentication, sessions, cookies & JWTs",
    "Ethical security principles & authorized scope",
    "STRIDE threat modeling & attack surfaces",
    "Cryptography fundamentals: AES, RSA & hashing",
    "Password salting, KDFs & PKI certificates",
    "Week 2 Revision & Crypto/Security Quiz",
    "Secure programming: SQL injection defense",
    "Secure programming: XSS, CSRF & CORS",
    "Access control (IDOR/RBAC) & input validation",
    "Firewalls, IDS/IPS & network hardening",
    "SOC log triage & anomaly indicators",
    "Cloud & IAM least-privilege basics",
    "Week 3 Defensive Lab Verification",
    "Security Project #1: Auth log analyzer script",
    "Security Project #2: OWASP config audit note",
    "Documentation & responsible reporting format",
    "SOC & AppSec interview Q&A drill",
    "Timed security & networking scenario quiz",
    "Resume tailoring for Cyber Security roles",
    "Explore Cyber Security openings on NCS/AICTE",
    "Application tracker & lab portfolio links",
    "30-Day Cyber Security Final Assessment",
  ],
  "robotics-iot": [
    "Electronics & voltage/current fundamentals",
    "Sensors: analog/digital & ADC conversion",
    "Noise filtering & sensor calibration",
    "Embedded programming: C bitwise & states",
    "Microcontrollers: GPIO, timers & PWM",
    "Serial buses: UART, I2C & SPI interfacing",
    "Week 1 Revision & Sensors/MCU Quiz",
    "Python for telemetry & data logging",
    "Control systems: open vs closed feedback",
    "PID controllers & tuning trade-offs",
    "Robotics kinematics: transforms & 2-link arms",
    "Actuators, motor drivers & differential drive",
    "ROS / modular robotics messaging concepts",
    "Week 2 Revision & Control/Robotics Quiz",
    "IoT development: HTTP vs MQTT pub/sub",
    "MQTT topics, QoS levels & JSON payloads",
    "Edge anomaly detection & low-power sleep",
    "IoT device security & TLS basics",
    "IoT Project #1: Sensor telemetry simulator",
    "Robotics Project #1: PID step response script",
    "Week 3 System Block Diagram Audit",
    "End-to-End Edge Alert Prototype",
    "Pinout, firmware & GitHub documentation",
    "Embedded/Robotics interview Q&A prep",
    "Timed control & IoT protocol problem drill",
    "Resume tailoring for Robotics & IoT roles",
    "Behavioral & hardware troubleshooting stories",
    "Explore Robotics & IoT internships on AICTE/NCS",
    "Verify eligibility & portal application notes",
    "30-Day Robotics & IoT Final Assessment",
  ],
};

export function getBranchRoadmapBlueprints(
  branch: string,
  targetRole: string,
  focusSkills: string[] = []
): BranchDayBlueprint[] {
  const catId = getVideoCategoryIdForBranch(branch);
  const seq = BRANCH_TOPIC_SEQUENCES[catId] ?? BRANCH_TOPIC_SEQUENCES["cse-it"];
  const roleLabel = targetRole.trim() || "Engineering Trainee";
  const branchLabel = branch.trim() || "Engineering";
  const extraSkill = focusSkills[0] ?? roleLabel;

  return seq.map((topic, index) => {
    const day = index + 1;
    let category = "Fundamentals";
    if (day >= 8 && day <= 14) category = "Core technical skills";
    else if (day >= 15 && day <= 21) category = "Practical projects";
    else if (day >= 22) category = "Portfolio, resume and interview preparation";

    const isWeeklyAssessment = day === 7 || day === 14 || day === 21 || day === 30;
    const action = isWeeklyAssessment
      ? `Complete revision notes and finish the ${topic} check for ${roleLabel} (${branchLabel}).`
      : `Study "${topic}", review important concepts, and solve the hands-on exercise tailored to ${roleLabel} (${extraSkill}).`;

    return {
      day,
      title: topic,
      category,
      action,
      measurableOutcome: isWeeklyAssessment
        ? `Day ${day} practice assessment scored & weak topics logged`
        : `Concept notes + completed exercise for ${topic}`,
      learningObjectives: [
        `Understand the core terminology and working principles of ${topic}.`,
        `Connect ${topic} directly to practical ${roleLabel} responsibilities in ${branchLabel}.`,
      ],
      importantConcepts: [
        `Core definitions & workflow for ${topic}`,
        `Common pitfalls and edge cases in ${topic}`,
        `Applied verification check for ${roleLabel}`,
      ],
      practicalExercise: isWeeklyAssessment
        ? `Take the Practice Test for "${topic}" without notes, then review every missed explanation carefully.`
        : `Build a small worked example or solve 3 structured drills on "${topic}" and verify your outputs.`,
    };
  });
}
