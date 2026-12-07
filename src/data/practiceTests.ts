import { getVideoCategoryIdForBranch } from "./teluguLearning";
import type {
  PracticeQuestion,
  PracticeTestSet,
  PracticeTestType,
  QuestionAttemptAnswer,
  TestDifficulty,
} from "../types";

interface TaggedQuestion extends PracticeQuestion {
  categoryIds: string[]; // e.g., ["ai-ml", "ai-ds"]
  topicTags: string[];
  difficulty: TestDifficulty;
}

const QUESTION_BANK: TaggedQuestion[] = [
  // === AI & ML ===
  {
    id: "aiml-q1",
    categoryIds: ["ai-ml", "ai-ds"],
    topicTags: ["python", "variables", "data types", "functions"],
    difficulty: "Beginner",
    questionType: "mcq",
    prompt: "In Python, which built-in data structure guarantees unique elements and provides O(1) average membership testing?",
    options: ["list", "tuple", "set", "str"],
    correctAnswerIndex: 2,
    explanation:
      "A Python set stores unique hashable items and supports average O(1) membership checks using 'in', unlike lists/tuples which scan linearly in O(n).",
  },
  {
    id: "aiml-q2",
    categoryIds: ["ai-ml"],
    topicTags: ["mathematics", "linear algebra", "vectors"],
    difficulty: "Beginner",
    questionType: "numerical",
    prompt:
      "Compute the dot product of vectors u = [2, -1, 4] and v = [3, 5, 1]. Enter a single number.",
    expectedNumericAnswer: "5",
    explanation: "Dot product = (2 × 3) + (-1 × 5) + (4 × 1) = 6 - 5 + 4 = 5.",
  },
  {
    id: "aiml-q3",
    categoryIds: ["ai-ml", "ai-ds"],
    topicTags: ["statistics", "machine learning", "evaluation"],
    difficulty: "Intermediate",
    questionType: "mcq",
    prompt:
      "When evaluating a fraud or rare-disease classifier with 99% negative samples and 1% positive samples, why is raw accuracy misleading?",
    options: [
      "Accuracy cannot be computed for binary classifiers",
      "A model predicting 'negative' for every sample still gets 99% accuracy while missing all positive cases",
      "Precision is always higher than accuracy on imbalanced data",
      "Confusion matrices only apply to regression models",
    ],
    correctAnswerIndex: 1,
    explanation:
      "On heavily imbalanced data, predicting only the majority class yields high accuracy with 0% recall; precision, recall, F1, and PR-AUC are far more informative.",
  },
  {
    id: "aiml-q4",
    categoryIds: ["ai-ml"],
    topicTags: ["deep learning", "neural networks"],
    difficulty: "Intermediate",
    questionType: "mcq",
    prompt: "What does the ReLU activation function compute for an input x?",
    options: ["1 / (1 + e^-x)", "max(0, x)", "tanh(x)", "x^2"],
    correctAnswerIndex: 1,
    explanation:
      "ReLU (Rectified Linear Unit) outputs max(0, x), helping mitigate vanishing gradients for positive activations compared to sigmoid or tanh.",
  },
  {
    id: "aiml-q5",
    categoryIds: ["ai-ml"],
    topicTags: ["generative ai", "llm", "deep learning"],
    difficulty: "Advanced",
    questionType: "mcq",
    prompt:
      "Why is Retrieval-Augmented Generation (RAG) commonly paired with Large Language Models in domain applications?",
    options: [
      "It eliminates tokenization completely",
      "It retrieves grounded external snippets into the prompt context so answers cite fresh or domain-specific facts without retraining weights",
      "It compresses neural weights to 1-bit integers",
      "It replaces gradient descent during pretraining",
    ],
    correctAnswerIndex: 1,
    explanation:
      "RAG fetches relevant external documents at query time and supplies them as context, reducing hallucinations and keeping facts current without fine-tuning weights.",
  },
  {
    id: "aiml-code-1",
    categoryIds: ["ai-ml", "ai-ds"],
    topicTags: ["python", "machine learning", "ai projects"],
    difficulty: "Intermediate",
    questionType: "coding",
    prompt:
      "Write a Python function `normalize_min_max(values)` that scales a non-empty list of numbers into [0.0, 1.0]. Handle the case where all elements are equal by returning zeros.",
    starterCode: `def normalize_min_max(values):
    # Scale values into [0.0, 1.0]; return [0.0] * len(values) if min == max
    pass`,
    testCases: [
      { input: "[10, 20, 30]", expectedOutput: "[0.0, 0.5, 1.0]" },
      { input: "[5, 5, 5]", expectedOutput: "[0.0, 0.0, 0.0]" },
    ],
    expectedKeywords: ["def normalize_min_max", "min(", "max(", "return"],
    sampleSolution: `def normalize_min_max(values):
    lo, hi = min(values), max(values)
    if hi == lo:
        return [0.0] * len(values)
    return [(x - lo) / (hi - lo) for x in values]`,
    explanation:
      "Min-max scaling computes (x - min) / (max - min). Checking hi == lo prevents division by zero when all values are identical.",
  },

  // === AI & DATA SCIENCE ===
  {
    id: "aids-q1",
    categoryIds: ["ai-ds", "cse-it"],
    topicTags: ["sql", "dbms", "data analysis"],
    difficulty: "Beginner",
    questionType: "mcq",
    prompt:
      "Which SQL clause filters grouped rows AFTER aggregate functions (like SUM or COUNT) have been calculated?",
    options: ["WHERE", "HAVING", "ORDER BY", "DISTINCT"],
    correctAnswerIndex: 1,
    explanation:
      "WHERE filters individual rows before grouping, whereas HAVING filters aggregated groups produced by GROUP BY.",
  },
  {
    id: "aids-q2",
    categoryIds: ["ai-ds"],
    topicTags: ["pandas", "numpy", "data analysis"],
    difficulty: "Beginner",
    questionType: "mcq",
    prompt:
      "In Pandas, which method computes summary statistics per category such as average salary per department?",
    options: ["df.sort_values()", "df.groupby('dept')['salary'].mean()", "df.drop_duplicates()", "df.transpose()"],
    correctAnswerIndex: 1,
    explanation:
      "df.groupby('dept')['salary'].mean() splits rows by department and computes the mean salary per group.",
  },
  {
    id: "aids-q3",
    categoryIds: ["ai-ds", "ai-ml"],
    topicTags: ["statistics", "data science"],
    difficulty: "Intermediate",
    questionType: "numerical",
    prompt:
      "A dataset contains values [4, 8, 6, 10, 12]. Calculate the arithmetic mean. Enter a single number.",
    expectedNumericAnswer: "8",
    explanation: "Mean = (4 + 8 + 6 + 10 + 12) / 5 = 40 / 5 = 8.",
  },
  {
    id: "aids-q4",
    categoryIds: ["ai-ds"],
    topicTags: ["data visualization", "data analysis"],
    difficulty: "Intermediate",
    questionType: "mcq",
    prompt:
      "Which chart type is most appropriate for inspecting outliers, median, and interquartile spread across categories?",
    options: ["Pie chart", "Box plot", "Stacked area chart", "Donut chart"],
    correctAnswerIndex: 1,
    explanation:
      "Box plots clearly show median, 25th/75th percentiles (IQR), whiskers, and outlier points across groups.",
  },
  {
    id: "aids-q5",
    categoryIds: ["ai-ds"],
    topicTags: ["machine learning", "data science projects"],
    difficulty: "Advanced",
    questionType: "mcq",
    prompt:
      "What causes data leakage when preparing features for a predictive model?",
    options: [
      "Removing null rows cleanly before splitting",
      "Fitting a StandardScaler or imputer on the full dataset BEFORE splitting into train and test sets",
      "Using cross-validation strictly on the training split",
      "Saving cleaned CSVs with UTF-8 encoding",
    ],
    correctAnswerIndex: 1,
    explanation:
      "Fitting scalers or encoders on combined train+test data leaks test distribution statistics into training. Always fit preprocessors only on the training fold.",
  },
  {
    id: "aids-code-1",
    categoryIds: ["ai-ds", "cse-it"],
    topicTags: ["sql", "data analysis", "dbms"],
    difficulty: "Intermediate",
    questionType: "coding",
    prompt:
      "Write a SQL query on table `orders(order_id, customer_id, amount)` that returns each `customer_id` and their `total_spent`, keeping only customers with `total_spent > 1000`, sorted highest first.",
    starterCode: `-- Write your SQL query below
SELECT customer_id, ...
FROM orders
`,
    testCases: [
      {
        input: "orders: (1, 'C1', 600), (2, 'C1', 500), (3, 'C2', 400)",
        expectedOutput: "C1 | 1100",
      },
    ],
    expectedKeywords: ["SELECT", "SUM(", "GROUP BY", "HAVING", "ORDER BY"],
    sampleSolution: `SELECT customer_id, SUM(amount) AS total_spent
FROM orders
GROUP BY customer_id
HAVING SUM(amount) > 1000
ORDER BY total_spent DESC;`,
    explanation:
      "Group by customer_id, aggregate with SUM(amount), filter groups with HAVING SUM(amount) > 1000, and order descending.",
  },

  // === CSE / IT ===
  {
    id: "cse-q1",
    categoryIds: ["cse-it"],
    topicTags: ["data structures", "dsa", "algorithms"],
    difficulty: "Beginner",
    questionType: "mcq",
    prompt: "What is the worst-case time complexity of Binary Search on a sorted array of size n?",
    options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"],
    correctAnswerIndex: 1,
    explanation: "Binary search halves the remaining search interval each step, running in O(log n) worst-case time.",
  },
  {
    id: "cse-q2",
    categoryIds: ["cse-it"],
    topicTags: ["dbms", "sql"],
    difficulty: "Intermediate",
    questionType: "mcq",
    prompt: "In database transactions, what does the 'I' (Isolation) property in ACID guarantee?",
    options: [
      "Transactions are compressed automatically",
      "Concurrent transactions execute without interfering with each other's intermediate state",
      "Primary keys are always auto-increment integers",
      "Backups run every hour",
    ],
    correctAnswerIndex: 1,
    explanation:
      "Isolation ensures concurrent transactions do not observe inconsistent uncommitted intermediate writes (dirty reads, etc.).",
  },
  {
    id: "cse-q3",
    categoryIds: ["cse-it"],
    topicTags: ["operating systems", "os"],
    difficulty: "Intermediate",
    questionType: "mcq",
    prompt: "Which set represents the four Coffman necessary conditions for a system deadlock?",
    options: [
      "Mutual Exclusion, Hold and Wait, No Preemption, Circular Wait",
      "Paging, Segmentation, Thrashing, Swapping",
      "Fork, Exec, Wait, Exit",
      "Throughput, Latency, Turnaround, Response Time",
    ],
    correctAnswerIndex: 0,
    explanation:
      "Deadlock requires all four Coffman conditions simultaneously: Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait.",
  },
  {
    id: "cse-q4",
    categoryIds: ["cse-it", "cyber-security"],
    topicTags: ["computer networks", "networking"],
    difficulty: "Beginner",
    questionType: "mcq",
    prompt: "Which protocol provides reliable, ordered, connection-oriented byte-stream delivery at the Transport Layer?",
    options: ["UDP", "ICMP", "TCP", "ARP"],
    correctAnswerIndex: 2,
    explanation:
      "TCP establishes a 3-way handshake and guarantees ordered, acknowledged delivery with flow and congestion control.",
  },
  {
    id: "cse-q5",
    categoryIds: ["cse-it"],
    topicTags: ["web development", "java", "software engineering", "react"],
    difficulty: "Advanced",
    questionType: "mcq",
    prompt: "Which HTTP status code properly indicates that a POST request created a new resource on the server?",
    options: ["200 OK", "201 Created", "304 Not Modified", "429 Too Many Requests"],
    correctAnswerIndex: 1,
    explanation:
      "HTTP 201 Created explicitly signals that a request succeeded and resulted in one or more new resources being created.",
  },
  {
    id: "cse-code-1",
    categoryIds: ["cse-it"],
    topicTags: ["data structures", "dsa", "python", "java", "c programming"],
    difficulty: "Intermediate",
    questionType: "coding",
    prompt:
      "Write a function `two_sum(nums, target)` that returns the pair of indices `(i, j)` whose elements add up to `target` in O(n) average time using a hash map/dictionary.",
    starterCode: `def two_sum(nums, target):
    # Return [i, j] where nums[i] + nums[j] == target
    seen = {}
    pass`,
    testCases: [
      { input: "nums=[2, 7, 11, 15], target=9", expectedOutput: "[0, 1]" },
      { input: "nums=[3, 2, 4], target=6", expectedOutput: "[1, 2]" },
    ],
    expectedKeywords: ["def two_sum", "for", "target", "return"],
    sampleSolution: `def two_sum(nums, target):
    seen = {}
    for i, val in enumerate(nums):
        comp = target - val
        if comp in seen:
            return [seen[comp], i]
        seen[val] = i
    return []`,
    explanation:
      "Storing previously seen values and indices in a dictionary lets you check if `target - val` exists in O(1) time per element.",
  },

  // === ECE / AI & EC ===
  {
    id: "ece-q1",
    categoryIds: ["ece-aiec", "robotics-iot"],
    topicTags: ["electronics fundamentals", "digital electronics"],
    difficulty: "Beginner",
    questionType: "mcq",
    prompt: "What is the minimum number of 2-input NAND gates required to build a 2-input OR gate?",
    options: ["1", "2", "3", "4"],
    correctAnswerIndex: 2,
    explanation:
      "By De Morgan's law, A + B = NAND(NAND(A, A), NAND(B, B)), which uses 3 two-input NAND gates.",
  },
  {
    id: "ece-q2",
    categoryIds: ["ece-aiec"],
    topicTags: ["signals and systems", "communication systems"],
    difficulty: "Intermediate",
    questionType: "numerical",
    prompt:
      "According to the Nyquist sampling theorem, what is the minimum sampling frequency (in kHz) to avoid aliasing for a baseband signal whose maximum frequency is 12 kHz? Enter a number.",
    expectedNumericAnswer: "24",
    explanation: "Nyquist rate fs >= 2 * f_max = 2 * 12 kHz = 24 kHz.",
  },
  {
    id: "ece-q3",
    categoryIds: ["ece-aiec", "robotics-iot"],
    topicTags: ["microcontrollers", "embedded systems"],
    difficulty: "Intermediate",
    questionType: "mcq",
    prompt:
      "Why is the `volatile` keyword used on a hardware status variable modified inside an Interrupt Service Routine (ISR) in Embedded C?",
    options: [
      "It doubles CPU clock frequency",
      "It prevents the compiler from caching the variable in a CPU register across loop checks",
      "It stores the variable in external EEPROM",
      "It enables hardware floating-point division",
    ],
    correctAnswerIndex: 1,
    explanation:
      "`volatile` forces the compiler to re-read the variable from memory each access instead of optimizing away checks on values updated by an ISR or peripheral register.",
  },
  {
    id: "ece-q4",
    categoryIds: ["ece-aiec"],
    topicTags: ["embedded systems", "microcontrollers", "communication systems"],
    difficulty: "Intermediate",
    questionType: "mcq",
    prompt: "Which serial bus typically requires only two open-drain lines (SDA and SCL) with pull-up resistors and supports multi-device 7-bit addressing?",
    options: ["SPI", "I2C", "UART", "Parallel bus"],
    correctAnswerIndex: 1,
    explanation:
      "I2C uses SDA (data) and SCL (clock) open-drain lines with pull-up resistors and device addresses.",
  },
  {
    id: "ece-q5",
    categoryIds: ["ece-aiec"],
    topicTags: ["ai applications in electronics", "embedded systems"],
    difficulty: "Advanced",
    questionType: "mcq",
    prompt:
      "What is the primary benefit of post-training INT8 quantization before deploying a neural network onto an ARM Cortex-M microcontroller?",
    options: [
      "It increases model parameter count 4x",
      "It reduces model Flash/RAM footprint by ~4x and uses fast integer MAC instructions",
      "It converts supervised learning into reinforcement learning",
      "It eliminates analog-to-digital conversion",
    ],
    correctAnswerIndex: 1,
    explanation:
      "Quantizing 32-bit floats to 8-bit integers shrinks weight memory ~4x and enables integer SIMD acceleration on tiny MCUs.",
  },

  // === EEE ===
  {
    id: "eee-q1",
    categoryIds: ["eee"],
    topicTags: ["electrical circuits", "measurements"],
    difficulty: "Beginner",
    questionType: "numerical",
    prompt:
      "An AC load draws RMS voltage 200 V and current 5 A at power factor 0.8 lagging. Calculate active power P (in Watts). Enter a single number.",
    expectedNumericAnswer: "800",
    explanation: "Active power P = V * I * cos(phi) = 200 * 5 * 0.8 = 800 W.",
  },
  {
    id: "eee-q2",
    categoryIds: ["eee"],
    topicTags: ["electrical machines"],
    difficulty: "Intermediate",
    questionType: "numerical",
    prompt:
      "A 4-pole, 50 Hz 3-phase induction motor runs at 1440 RPM. Compute percentage slip (%). Enter a single number.",
    expectedNumericAnswer: "4",
    explanation: "Synchronous speed Ns = 120 * 50 / 4 = 1500 RPM. Slip = (1500 - 1440) / 1500 = 0.04 = 4%.",
  },
  {
    id: "eee-q3",
    categoryIds: ["eee"],
    topicTags: ["power electronics"],
    difficulty: "Intermediate",
    questionType: "numerical",
    prompt:
      "An ideal DC-DC Buck converter has input voltage Vin = 48 V and operates at duty cycle D = 0.25. What is the steady-state output voltage Vout (in Volts)?",
    expectedNumericAnswer: "12",
    explanation: "For an ideal continuous-conduction Buck converter, Vout = D * Vin = 0.25 * 48 = 12 V.",
  },
  {
    id: "eee-q4",
    categoryIds: ["eee"],
    topicTags: ["power systems"],
    difficulty: "Intermediate",
    questionType: "mcq",
    prompt:
      "Under light or no-load conditions on a long overhead AC transmission line, why can receiving-end voltage exceed sending-end voltage (Ferranti effect)?",
    options: [
      "Due to shunt capacitive charging current flowing through line inductance",
      "Due to transformer core hysteresis",
      "Because DC resistance becomes negative",
      "Because protective relays boost voltage",
    ],
    correctAnswerIndex: 0,
    explanation:
      "Leading capacitive charging current of a long unloaded line passes through inductive reactance, causing a voltage rise at the receiving end.",
  },
  {
    id: "eee-q5",
    categoryIds: ["eee", "robotics-iot"],
    topicTags: ["control systems"],
    difficulty: "Advanced",
    questionType: "mcq",
    prompt: "In a linear time-invariant (LTI) control system, what indicates BIBO instability in the s-plane?",
    options: [
      "All closed-loop poles lie strictly in the open left-half s-plane",
      "At least one closed-loop pole lies in the open right-half s-plane",
      "Zeros exist in the left-half s-plane",
      "System type equals 1",
    ],
    correctAnswerIndex: 1,
    explanation:
      "Any pole with positive real part (in the right-half s-plane) produces an exponentially growing term e^(sigma*t), making the system unstable.",
  },

  // === MECHANICAL ===
  {
    id: "mech-q1",
    categoryIds: ["mechanical"],
    topicTags: ["thermodynamics"],
    difficulty: "Beginner",
    questionType: "numerical",
    prompt:
      "A Carnot heat engine operates between source temperature TH = 800 K and sink temperature TL = 400 K. Calculate its thermal efficiency in percent (%).",
    expectedNumericAnswer: "50",
    explanation: "Carnot efficiency = (1 - TL/TH) * 100 = (1 - 400/800) * 100 = 50%.",
  },
  {
    id: "mech-q2",
    categoryIds: ["mechanical"],
    topicTags: ["fluid mechanics"],
    difficulty: "Intermediate",
    questionType: "numerical",
    prompt:
      "Incompressible water flows steadily at 2 m/s through a pipe of area 0.04 m². It enters a narrower section of area 0.01 m². What is the velocity (in m/s) in the narrower section?",
    expectedNumericAnswer: "8",
    explanation: "By Continuity (A1 * V1 = A2 * V2), V2 = (0.04 * 2) / 0.01 = 8 m/s.",
  },
  {
    id: "mech-q3",
    categoryIds: ["mechanical"],
    topicTags: ["engineering mechanics", "cad and design"],
    difficulty: "Beginner",
    questionType: "mcq",
    prompt: "In GD&T and shaft-hole engineering fits, what defines a clearance fit?",
    options: [
      "The smallest hole diameter is always larger than the largest shaft diameter",
      "The shaft is always larger than the hole",
      "The tolerance zones overlap unpredictably",
      "Thermal shrinking is required to assemble parts",
    ],
    correctAnswerIndex: 0,
    explanation:
      "A clearance fit guarantees positive clearance under all tolerance extremes because minimum hole size exceeds maximum shaft size.",
  },
  {
    id: "mech-q4",
    categoryIds: ["mechanical"],
    topicTags: ["manufacturing"],
    difficulty: "Intermediate",
    questionType: "mcq",
    prompt:
      "Which CNC G-code command normally specifies linear feed interpolation along a straight line?",
    options: ["G00", "G01", "G02", "M06"],
    correctAnswerIndex: 1,
    explanation:
      "G01 executes controlled linear feed motion, whereas G00 is rapid positioning and G02/G03 are circular arcs.",
  },
  {
    id: "mech-q5",
    categoryIds: ["mechanical", "robotics-iot"],
    topicTags: ["robotics and automation", "robotics"],
    difficulty: "Advanced",
    questionType: "numerical",
    prompt:
      "A pinion with 20 teeth drives a gear with 60 teeth. If the pinion turns at 900 RPM, what is the driven gear speed (in RPM)?",
    expectedNumericAnswer: "300",
    explanation: "N2 = N1 * (T1 / T2) = 900 * (20 / 60) = 300 RPM.",
  },

  // === CIVIL ===
  {
    id: "civil-q1",
    categoryIds: ["civil"],
    topicTags: ["structural engineering"],
    difficulty: "Beginner",
    questionType: "numerical",
    prompt:
      "A simply supported beam of span L = 4 m carries a uniformly distributed load w = 10 kN/m. Calculate maximum bending moment (wL²/8) in kN·m.",
    expectedNumericAnswer: "20",
    explanation: "M_max = (w * L²) / 8 = (10 * 16) / 8 = 20 kN·m.",
  },
  {
    id: "civil-q2",
    categoryIds: ["civil"],
    topicTags: ["surveying"],
    difficulty: "Intermediate",
    questionType: "numerical",
    prompt:
      "A leveling instrument reads Back Sight = 1.50 m on a Benchmark of Reduced Level (RL) 100.00 m, and Fore Sight = 2.10 m on Station B. What is the Reduced Level of Station B (in meters)?",
    expectedNumericAnswer: "99.4",
    explanation: "Height of Instrument (HI) = 100.00 + 1.50 = 101.50 m. RL(B) = HI - FS = 101.50 - 2.10 = 99.40 m.",
  },
  {
    id: "civil-q3",
    categoryIds: ["civil"],
    topicTags: ["concrete technology", "building materials"],
    difficulty: "Beginner",
    questionType: "mcq",
    prompt: "What does the concrete slump cone test primarily measure on a construction site?",
    options: [
      "28-day tensile modulus",
      "Workability and consistency of fresh concrete",
      "Aggregate Los Angeles abrasion value",
      "Soil liquid limit",
    ],
    correctAnswerIndex: 1,
    explanation:
      "The slump test checks consistency and workability of fresh concrete batches before placement.",
  },
  {
    id: "civil-q4",
    categoryIds: ["civil"],
    topicTags: ["geotechnical engineering"],
    difficulty: "Intermediate",
    questionType: "numerical",
    prompt: "A soil sample has a void ratio e = 0.5. Calculate its porosity n (as a decimal, e.g. 0.33).",
    expectedNumericAnswer: "0.33",
    explanation: "Porosity n = e / (1 + e) = 0.5 / 1.5 = 0.333... (~0.33).",
  },
  {
    id: "civil-q5",
    categoryIds: ["civil"],
    topicTags: ["transportation engineering"],
    difficulty: "Advanced",
    questionType: "mcq",
    prompt: "What are the two components added together to compute total Stopping Sight Distance (SSD)?",
    options: [
      "Superelevation + camber distance",
      "Lag distance (reaction time) + braking distance",
      "Transition curve length + chord length",
      "Sight triangle + lane width",
    ],
    correctAnswerIndex: 1,
    explanation:
      "SSD = lag distance traveled during perception-reaction time (v * t) plus braking distance required to come to a complete stop.",
  },

  // === CYBER SECURITY ===
  {
    id: "cyber-q1",
    categoryIds: ["cyber-security"],
    topicTags: ["computer security concepts", "secure programming"],
    difficulty: "Beginner",
    questionType: "mcq",
    prompt: "What is the most reliable defense against SQL Injection in backend database queries?",
    options: [
      "Removing SQL comments on the frontend only",
      "Using parameterized queries / prepared statements that separate SQL code from user values",
      "Base64-encoding user inputs",
      "Disabling HTTPS",
    ],
    correctAnswerIndex: 1,
    explanation:
      "Parameterized queries bind inputs strictly as data literals rather than executable SQL syntax.",
  },
  {
    id: "cyber-q2",
    categoryIds: ["cyber-security"],
    topicTags: ["cryptography fundamentals"],
    difficulty: "Intermediate",
    questionType: "mcq",
    prompt: "Why should application passwords be stored with a unique random salt and slow KDF (e.g., Argon2 or bcrypt) instead of plain SHA-256?",
    options: [
      "Salts make passwords reversible for admins",
      "Unique salts defeat precomputed rainbow tables and slow KDFs raise brute-force cracking cost dramatically",
      "SHA-256 encrypts rather than hashes",
      "Slow KDFs shrink database column width",
    ],
    correctAnswerIndex: 1,
    explanation:
      "Salts guarantee identical passwords yield distinct hashes, and memory/work-factor KDFs slow GPU brute-force attacks.",
  },
  {
    id: "cyber-q3",
    categoryIds: ["cyber-security", "cse-it"],
    topicTags: ["linux", "networking fundamentals"],
    difficulty: "Beginner",
    questionType: "mcq",
    prompt: "In Linux, what permissions does `chmod 600 ~/.ssh/id_ed25519` grant?",
    options: [
      "Read/write/execute for everyone",
      "Read and write only for the file owner; zero permissions for group and others",
      "Read-only for group and others",
      "Execute-only for owner",
    ],
    correctAnswerIndex: 1,
    explanation:
      "6 = 4(read) + 2(write) for owner, while 0 and 0 revoke all permissions for group and others.",
  },
  {
    id: "cyber-q4",
    categoryIds: ["cyber-security"],
    topicTags: ["ethical security principles"],
    difficulty: "Intermediate",
    questionType: "mcq",
    prompt: "Before performing any vulnerability scan against a target host, what is mandatory under ethical security rules?",
    options: [
      "Checking social media comments",
      "Explicit written authorization and clear scope boundaries from the system owner",
      "Using default credentials first",
      "Waiting until midnight",
    ],
    correctAnswerIndex: 1,
    explanation:
      "Written authorization and well-defined scope distinguish lawful security testing from unauthorized intrusion.",
  },
  {
    id: "cyber-code-1",
    categoryIds: ["cyber-security"],
    topicTags: ["secure programming", "python"],
    difficulty: "Intermediate",
    questionType: "coding",
    prompt:
      "Write a small defensive Python helper `is_safe_username(name)` returning True only if `name` is 3–20 characters long and contains only ASCII letters, digits, or underscores.",
    starterCode: `import re

def is_safe_username(name: str) -> bool:
    # Validate allowlist pattern ^[A-Za-z0-9_]{3,20}$
    pass`,
    testCases: [
      { input: "'aarav_27'", expectedOutput: "True" },
      { input: "'admin; DROP TABLE'", expectedOutput: "False" },
    ],
    expectedKeywords: ["re.", "bool", "return"],
    sampleSolution: `import re

def is_safe_username(name: str) -> bool:
    return bool(re.fullmatch(r"[A-Za-z0-9_]{3,20}", name or ""))`,
    explanation:
      "Using strict allowlist validation (`re.fullmatch`) rejects injection characters, whitespace, and control bytes.",
  },

  // === ROBOTICS & IOT ===
  {
    id: "iot-q1",
    categoryIds: ["robotics-iot", "ece-aiec"],
    topicTags: ["sensors", "microcontrollers"],
    difficulty: "Beginner",
    questionType: "numerical",
    prompt:
      "A 10-bit ADC operates on a 0 to 5 V reference range (1024 steps). Roughly how many millivolts per step (mV) does 1 LSB correspond to? Round to 1 decimal place (e.g. 4.9).",
    expectedNumericAnswer: "4.9",
    explanation: "Resolution = 5000 mV / 1024 = 4.88 mV/step ≈ 4.9 mV.",
  },
  {
    id: "iot-q2",
    categoryIds: ["robotics-iot"],
    topicTags: ["iot development"],
    difficulty: "Beginner",
    questionType: "mcq",
    prompt: "In MQTT messaging, what does QoS Level 1 guarantee?",
    options: [
      "Fire-and-forget at most once",
      "At least once delivery (with PUBACK acknowledgment)",
      "Encrypted TLS cipher selection",
      "Local SD-card logging",
    ],
    correctAnswerIndex: 1,
    explanation:
      "MQTT QoS 1 delivers messages at least once by waiting for PUBACK confirmation from the receiver.",
  },
  {
    id: "iot-q3",
    categoryIds: ["robotics-iot", "eee"],
    topicTags: ["control systems"],
    difficulty: "Intermediate",
    questionType: "mcq",
    prompt: "In a PID feedback controller, which term primarily eliminates steady-state offset error to a constant step setpoint?",
    options: ["Proportional (P)", "Integral (I)", "Derivative (D)", "Feedforward noise"],
    correctAnswerIndex: 1,
    explanation:
      "The Integral (I) term accumulates residual error over time, driving steady-state error to zero on constant step setpoints.",
  },
  {
    id: "iot-q4",
    categoryIds: ["robotics-iot"],
    topicTags: ["robotics"],
    difficulty: "Intermediate",
    questionType: "numerical",
    prompt:
      "A differential-drive robot has wheel radius r = 0.05 m and both wheels rotate at 10 rad/s forward. What is its forward linear speed v (in m/s)?",
    expectedNumericAnswer: "0.5",
    explanation: "Linear speed v = r * omega = 0.05 m * 10 rad/s = 0.5 m/s.",
  },
  {
    id: "iot-code-1",
    categoryIds: ["robotics-iot", "ece-aiec"],
    topicTags: ["embedded programming", "sensors"],
    difficulty: "Intermediate",
    questionType: "coding",
    prompt:
      "Write a Python function `moving_average(readings, window)` that returns the simple moving average list once `window` samples have been seen.",
    starterCode: `def moving_average(readings, window):
    # Return list of averages for each complete window slice
    pass`,
    testCases: [
      { input: "readings=[10, 20, 30, 40], window=2", expectedOutput: "[15.0, 25.0, 35.0]" },
    ],
    expectedKeywords: ["def moving_average", "sum(", "return"],
    sampleSolution: `def moving_average(readings, window):
    return [
        sum(readings[i : i + window]) / window
        for i in range(len(readings) - window + 1)
    ]`,
    explanation:
      "Moving-average filters smooth high-frequency sensor jitter cleanly before threshold triggers or PID control.",
  },
];

function scoreRelevance(q: TaggedQuestion, categoryId: string, topicLower: string, difficulty: TestDifficulty): number {
  let score = 0;
  if (q.categoryIds.includes(categoryId)) score += 10;
  if (q.difficulty === difficulty) score += 3;
  const words = topicLower.split(/[^a-z0-9]+/).filter((w) => w.length >= 2);
  for (const tag of q.topicTags) {
    if (topicLower.includes(tag) || tag.includes(topicLower)) {
      score += 8;
    } else if (words.some((w) => tag.includes(w))) {
      score += 4;
    }
  }
  return score;
}

export function buildCuratedPracticeTest(params: {
  branch: string;
  topic: string;
  testType: PracticeTestType;
  difficulty: TestDifficulty;
  roadmapDay?: number;
  weekNumber?: number;
}): PracticeTestSet {
  const categoryId = getVideoCategoryIdForBranch(params.branch);
  const topicClean = params.topic.trim() || "Core Foundations";
  const topicLower = topicClean.toLowerCase();

  let pool = QUESTION_BANK.filter((q) => q.categoryIds.includes(categoryId));
  if (pool.length === 0) {
    pool = QUESTION_BANK.filter((q) => q.categoryIds.includes("cse-it"));
  }

  if (params.testType === "coding") {
    const codeOnly = pool.filter((q) => q.questionType === "coding");
    if (codeOnly.length > 0) {
      pool = [...codeOnly, ...pool.filter((q) => q.questionType !== "coding")];
    }
  } else if (params.testType === "numerical") {
    const numOnly = pool.filter((q) => q.questionType === "numerical" || q.questionType === "mcq");
    if (numOnly.length > 0) {
      pool = numOnly;
    }
  }

  const ranked = [...pool].sort(
    (a, b) =>
      scoreRelevance(b, categoryId, topicLower, params.difficulty) -
      scoreRelevance(a, categoryId, topicLower, params.difficulty)
  );

  const desiredCount =
    params.testType === "monthly"
      ? Math.min(8, ranked.length)
      : params.testType === "weekly"
      ? Math.min(6, ranked.length)
      : Math.min(5, ranked.length);

  const selected = ranked.slice(0, desiredCount).map(({ categoryIds: _c, topicTags: _t, difficulty: _d, ...rest }) => rest);

  // Add one topic-focused scenario question so every custom topic also tests exact day focus
  const typeLabelMap: Record<PracticeTestType, string> = {
    daily: params.roadmapDay ? `Day ${params.roadmapDay} Practice Test` : "Daily Practice Test",
    topic: "Topic-Wise Quiz",
    branch: "Branch-Wise Assessment",
    weekly: params.weekNumber ? `Week ${params.weekNumber} Assessment` : "Weekly Assessment",
    monthly: "30-Day Monthly Comprehensive Assessment",
    coding: "Coding Challenge",
    numerical: "Numerical & Conceptual Exercise",
  };

  return {
    id: `curated-${categoryId}-${params.testType}-${params.difficulty.toLowerCase()}-${Date.now()}`,
    title: `${typeLabelMap[params.testType]}: ${topicClean}`,
    topic: topicClean,
    branch: params.branch,
    testType: params.testType,
    difficulty: params.difficulty,
    roadmapDay: params.roadmapDay,
    weekNumber: params.weekNumber,
    questions: selected,
    generatedBy: "curated",
    disclaimer:
      "Curated branch-specific assessment bank. Use AI Question Generator for fresh dynamic questions on niche custom topics.",
  };
}

export function evaluatePracticeTest(params: {
  test: PracticeTestSet;
  responses: Record<string, { selectedOptionIndex?: number; textResponse?: string }>;
}): {
  score: number;
  totalQuestions: number;
  percentage: number;
  answers: QuestionAttemptAnswer[];
} {
  const answers: QuestionAttemptAnswer[] = params.test.questions.map((q) => {
    const resp = params.responses[q.id] ?? {};

    if (q.questionType === "mcq") {
      const selectedIdx = resp.selectedOptionIndex;
      const correctIdx = q.correctAnswerIndex ?? 0;
      const isCorrect = selectedIdx === correctIdx;
      const correctDisplay = q.options?.[correctIdx] ?? "Correct option unavailable";
      return {
        questionId: q.id,
        prompt: q.prompt,
        questionType: q.questionType,
        selectedOptionIndex: selectedIdx,
        isCorrect,
        correctDisplay,
        explanation: q.explanation,
      };
    }

    if (q.questionType === "numerical") {
      const raw = (resp.textResponse ?? "").trim();
      const expectedRaw = (q.expectedNumericAnswer ?? "").trim();
      const parsedUser = Number(raw.replace(/[^0-9.-]/g, ""));
      const parsedExpected = Number(expectedRaw.replace(/[^0-9.-]/g, ""));
      const isCorrect =
        raw.length > 0 &&
        Number.isFinite(parsedUser) &&
        Number.isFinite(parsedExpected) &&
        Math.abs(parsedUser - parsedExpected) <= Math.max(0.05, Math.abs(parsedExpected) * 0.02);

      return {
        questionId: q.id,
        prompt: q.prompt,
        questionType: q.questionType,
        textResponse: raw,
        isCorrect,
        correctDisplay: expectedRaw,
        explanation: q.explanation,
      };
    }

    // Coding challenge check: verifies starter wasn't submitted unmodified and required logic keywords appear
    const code = (resp.textResponse ?? "").trim();
    const keywords = (q.expectedKeywords ?? []).filter(Boolean);
    const hasReturn = /return|SELECT|printf|System\.out/i.test(code);
    const matchedKeywords = keywords.filter((kw) =>
      code.toLowerCase().includes(kw.toLowerCase())
    );
    const isModified =
      code.length > 20 &&
      code !== (q.starterCode ?? "").trim() &&
      !/\bpass\b/.test(code.replace(/password|bypass/gi, ""));
    const isCorrect =
      isModified &&
      hasReturn &&
      (keywords.length === 0 || matchedKeywords.length >= Math.max(1, Math.ceil(keywords.length * 0.6)));

    return {
      questionId: q.id,
      prompt: q.prompt,
      questionType: q.questionType,
      textResponse: code,
      isCorrect,
      correctDisplay: q.sampleSolution ?? "See reference implementation in explanation",
      explanation: q.explanation,
    };
  });

  const score = answers.filter((a) => a.isCorrect).length;
  const totalQuestions = answers.length;
  const percentage = totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0;

  return { score, totalQuestions, percentage, answers };
}
